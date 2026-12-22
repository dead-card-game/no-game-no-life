"""
Portable SDXL + Satoshi Matsuura E20 LoRA tile & sprite repaint pipeline.

Works out-of-the-box on any machine (Windows/Linux CUDA GPU, macOS Apple Silicon MPS, or CPU):
- Reads LoRA weights from `<repo>/models/matsuura_sdxl_lora_e20.safetensors`
- Caches SDXL 1.0 Base (fp16) + sdxl-vae-fp16-fix in `<repo>/hf_cache/`
  (automatically downloads from HuggingFace on first run, then runs offline thereafter)

Examples:
  # Fast single-tile 384x384 E20 repaint (< 3 GB VRAM, safe on 6GB GPUs):
  python tools/pet/infer_e20.py --tile 27 --prompt "tangled pile of wet driftwood planks broken terracotta pottery shard and mossy sewer debris trash"

  # Full 768x768 sprite-group E20 repaint (e.g. decor, iron, stone, room, study, passage, hero):
  python tools/pet/infer_e20.py decor
"""
from __future__ import annotations

import argparse
import json
import os
import sys
import time
from pathlib import Path

os.environ.setdefault("HF_HUB_DISABLE_PROGRESS_BARS", "0")
os.environ.setdefault("USE_TF", "0")

import torch
from accelerate import cpu_offload
from diffusers import (
    AutoencoderKL,
    EulerAncestralDiscreteScheduler,
    StableDiffusionXLImg2ImgPipeline,
    StableDiffusionXLPipeline,
)
from PIL import Image

REPO_ROOT = Path(__file__).resolve().parents[2]
E20_DIR = Path(__file__).resolve().parent / "e20"
MODELS_DIR = REPO_ROOT / "models"
HF_CACHE_DIR = REPO_ROOT / "hf_cache"

JOBS: dict[str, tuple[float, str]] = {
    "room": (
        0.52,
        "rustic little wooden bed with red quilt, straw, bucket, books, stool, crate, barrel, skull, candles",
    ),
    "stone": (
        0.56,
        "seamless orthographic top down worn limestone tiles in warm pale grey, honey sandstone floor, rippling blue green water, mossy grey block stone wall in horizontal bands, subtle fine natural mineral cracks, no objects",
    ),
    "hero": (
        0.47,
        "character turnaround walk cycle sprite sheet of the same tiny cute traveller, round face, simple black oval eyes, brown bangs, orange red pointed sleeping cap with a small yellow pompom, ochre scarf with round bell, short teal cloak, brown boots, first row front view, second and third side views, last row back view",
    ),
    "decor": (
        0.45,
        "tiny embroidered red pennant, burning torch, tangled pile of wet driftwood planks broken pottery and sewer debris trash, iron manacles and chains, emerald green framed iron bar jail door with hinges and green lock, circular grate, emerald jade green ornate key, arched barred window, straw",
    ),
    "study": (
        0.43,
        "small bowl, torch, wooden bookcase with old books, four plain teal tiles with simple geometric white emblems, writing desk with open book, red star playing card",
    ),
    "iron": (
        0.42,
        "green playing card, iron bar jail gate doors with side doorposts hinges and silver or brass lock plates, iron fence bars, iron grate, two wooden ladders, stone crack and golden spark",
    ),
    "passage": (
        0.46,
        "floor drain grates, teal carpet, bronze pipe, a tiny orange hooded traveller, a round steel helmet knight with red plume, wooden stairs, light",
    ),
    "room2": (
        0.355,
        "wood bed, hay, bucket, stacked books, wooden boxes, barrel, skull, three white candles",
    ),
    "hero2": (
        0.43,
        "sprite sheet, tiny traveller with a red cap, black oval eyes, golden scarf, teal cape, brown boots, front side back views",
    ),
}

NEGATIVE = (
    "letters, lettering, text, number, signature, watermark, border, "
    "photorealistic, 3d, darkness, high contrast, extra limbs"
)


def pick_device() -> tuple[torch.device, torch.dtype]:
    if torch.cuda.is_available():
        return torch.device("cuda:0"), torch.float16
    if hasattr(torch.backends, "mps") and torch.backends.mps.is_available():
        return torch.device("mps"), torch.float16
    return torch.device("cpu"), torch.float32


def load_pipeline(lora_name: str, scale: float):
    device, dtype = pick_device()
    lora_path = MODELS_DIR / lora_name
    if not lora_path.exists():
        raise FileNotFoundError(
            f"Missing LoRA checkpoint: {lora_path}\n"
            f"Run `npm run lora:check` or follow docs/MIGRATION.md to pull it from Google Drive."
        )

    HF_CACHE_DIR.mkdir(parents=True, exist_ok=True)
    has_cached_sdxl = any(HF_CACHE_DIR.glob("*stable-diffusion-xl-base-1.0*"))
    common_kwargs = dict(
        torch_dtype=dtype,
        cache_dir=str(HF_CACHE_DIR),
        local_files_only=has_cached_sdxl,
    )
    if not has_cached_sdxl:
        print("First run on this machine: downloading SDXL 1.0 Base (fp16) + VAE into hf_cache/...")

    class DeviceXL(StableDiffusionXLPipeline):
        @property
        def _execution_device(self):
            return device

    class DeviceEdit(StableDiffusionXLImg2ImgPipeline):
        @property
        def _execution_device(self):
            return device

    vae = AutoencoderKL.from_pretrained("madebyollin/sdxl-vae-fp16-fix", **common_kwargs)
    base_kwargs = dict(vae=vae, use_safetensors=True, **common_kwargs)
    if dtype == torch.float16:
        base_kwargs["variant"] = "fp16"
    p = DeviceXL.from_pretrained("stabilityai/stable-diffusion-xl-base-1.0", **base_kwargs)
    p.scheduler = EulerAncestralDiscreteScheduler.from_config(p.scheduler.config)
    p.load_lora_weights(str(MODELS_DIR), weight_name=lora_name)
    p.fuse_lora(lora_scale=scale)
    p.unload_lora_weights()
    p.vae.enable_tiling()
    p.set_progress_bar_config(disable=True)

    q = DeviceEdit(
        vae=p.vae,
        unet=p.unet,
        text_encoder=p.text_encoder,
        text_encoder_2=p.text_encoder_2,
        tokenizer=p.tokenizer,
        tokenizer_2=p.tokenizer_2,
        scheduler=p.scheduler,
        add_watermarker=False,
    )
    q.set_progress_bar_config(disable=True)
    return p, q, device


@torch.no_grad()
def stage_prompts(p, device: torch.device, pairs: dict[str, tuple[str, str]]):
    p.text_encoder.to(device)
    p.text_encoder_2.to(device)
    keys = (
        "prompt_embeds",
        "negative_prompt_embeds",
        "pooled_prompt_embeds",
        "negative_pooled_prompt_embeds",
    )
    embeds = {
        k: dict(zip(keys, p.encode_prompt(prompt=v[0], negative_prompt=v[1])))
        for k, v in pairs.items()
    }
    if device.type == "cuda":
        p.text_encoder.to("cpu")
        p.text_encoder_2.to("cpu")
        torch.cuda.empty_cache()
        for name, block in p.unet.named_children():
            if name == "mid_block":
                cpu_offload(block, execution_device=device)
            else:
                block.to(device)
        p.vae.to(device)
        p.vae.tile_sample_min_size = 384
        p.vae.tile_latent_min_size = 48
    else:
        p.unet.to(device)
        p.vae.to(device)
    return embeds


def make_single_tile_guide(tile_id: int) -> Path:
    src_sheet = E20_DIR / "source" / "Deck.png"
    if not src_sheet.exists():
        raise FileNotFoundError(f"Missing procedural source sheet: {src_sheet}")
    sheet = Image.open(src_sheet).convert("RGBA")
    sx, sy = (tile_id % 12) * 48, (tile_id // 12) * 48
    crop = sheet.crop((sx, sy, sx + 48, sy + 48)).resize((232, 232), Image.Resampling.NEAREST)
    guide = Image.new("RGB", (384, 384), (244, 235, 212))
    guide.paste(crop, (76, 76), crop)
    out_path = E20_DIR / "guides" / f"tile{tile_id}.png"
    out_path.parent.mkdir(parents=True, exist_ok=True)
    guide.save(out_path)
    return out_path


def main():
    parser = argparse.ArgumentParser(description="Run E20 LoRA gouache repaint for Pet tiles/sprites")
    parser.add_argument("groups", nargs="*", help="Group names to render (e.g. decor, iron, stone, hero)")
    parser.add_argument("--tile", type=int, help="Fast 384x384 single-tile repaint by tile index (0..59)")
    parser.add_argument("--prompt", type=str, help="Subject description when using --tile")
    parser.add_argument("--strength", type=float, default=0.45, help="Img2img strength for --tile")
    parser.add_argument("--steps", type=int, default=22, help="Inference steps for --tile (26 for groups)")
    parser.add_argument("--seed", type=int, help="Optional override seed")
    parser.add_argument("--lora", type=str, default="matsuura_sdxl_lora_e20.safetensors")
    parser.add_argument("--scale", type=float, default=0.82)
    parser.add_argument("--force", action="store_true", help="Re-render even if raw output already exists")
    args = parser.parse_args()

    torch.set_num_threads(4)
    (E20_DIR / "raw").mkdir(parents=True, exist_ok=True)

    if args.tile is not None:
        if not args.prompt:
            parser.error("--prompt is required when --tile is specified")
        guide_path = make_single_tile_guide(args.tile)
        full_prompt = (
            f"matsuura_style, {args.prompt}, fantasy RPG game art, charming gouache picture book, "
            "delicate sepia ink contours, tactile dry brush texture, soft warm daylight, "
            "flat muted colors, isolated sprite on plain ivory background"
        )
        p, q, device = load_pipeline(args.lora, args.scale)
        print(f"Device: {device} | Rendering tile {args.tile}...", flush=True)
        emb = stage_prompts(p, device, {"tile": (full_prompt, NEGATIVE)})
        t0 = time.monotonic()
        seed = args.seed if args.seed is not None else (4800 + args.tile)
        out = q(
            **emb["tile"],
            strength=args.strength,
            num_inference_steps=args.steps,
            guidance_scale=5.5,
            image=Image.open(guide_path).convert("RGB"),
            generator=torch.Generator(device="cpu").manual_seed(seed),
        ).images[0]
        raw_png = E20_DIR / "raw" / f"tile{args.tile}.png"
        out.save(raw_png)
        print(f"Saved {raw_png} in {round(time.monotonic() - t0, 2)}s", flush=True)
        return

    tasks: dict[str, tuple[str, str, float, int]] = {}
    for i, (name, (strength, desc)) in enumerate(JOBS.items()):
        if args.groups and name not in args.groups:
            continue
        if not args.force and all((E20_DIR / "raw" / (name + ext)).exists() for ext in (".png", ".json")):
            continue
        prompt = (
            f"matsuura_style, {desc}, fantasy RPG game art, charming gouache picture book, "
            "delicate sepia ink contours, tactile dry brush texture, soft warm daylight, flat muted colors, "
            + ("flat tiled texture" if name == "stone" else "separate isolated sprites on plain ivory background")
        )
        if name.endswith("2"):
            prompt = (
                f"matsuura_style, {desc}, hand painted fantasy RPG game props, "
                "delicate ink lines, dry gouache on ivory, warm muted colors"
            )
        tasks[name] = (prompt, NEGATIVE, strength, args.seed if args.seed is not None else (4821 + i))

    if not tasks:
        print("Nothing to render (pass --force or specify group names / --tile).")
        return

    p, q, device = load_pipeline(args.lora, args.scale)
    print(f"Device: {device} | Queue: {list(tasks)}", flush=True)
    emb = stage_prompts(p, device, {k: v[:2] for k, v in tasks.items()})
    for k, (prompt, negative, strength, seed) in tasks.items():
        guide_file = E20_DIR / "guides" / (k.rstrip("2") + ".png")
        if not guide_file.exists():
            raise FileNotFoundError(f"Missing guide {guide_file} — run `node tools/pet/repaint.cjs` first.")
        print(f"Rendering {k}...", flush=True)
        t0 = time.monotonic()
        params = dict(strength=strength, num_inference_steps=26, guidance_scale=5.5)
        result = q(
            **emb[k],
            **params,
            image=Image.open(guide_file).convert("RGB"),
            generator=torch.Generator(device="cpu").manual_seed(seed),
        ).images[0]
        result.save(E20_DIR / "raw" / f"{k}.png")
        meta = dict(
            **params,
            prompt=prompt,
            negative=negative,
            seed=seed,
            model=args.lora,
            scale=args.scale,
            seconds=round(time.monotonic() - t0, 2),
        )
        (E20_DIR / "raw" / f"{k}.json").write_text(json.dumps(meta, indent=2), encoding="utf-8")
        print(f"Saved {k} ({meta['seconds']}s)", flush=True)


if __name__ == "__main__":
    main()
