#!/usr/bin/env python3
"""Build GRIND MODE Android PNG launcher icons and splash from the supplied skull SVG.
The Android 26+ adaptive icon also has a source-controlled vector fallback.
"""
import io
from pathlib import Path
import cairosvg
from PIL import Image, ImageDraw
root=Path(__file__).resolve().parents[1]
src=root/'frontend/public/grind-skull.svg'
base=root/'frontend/android/app/src/main/res'
for density,size in [('ldpi',36),('mdpi',48),('hdpi',72),('xhdpi',96),('xxhdpi',144),('xxxhdpi',192)]:
    folder=base/('mipmap-'+density)
    folder.mkdir(parents=True,exist_ok=True)
    for name,foreground in [('ic_launcher.png',False),('ic_launcher_round.png',False),('ic_launcher_foreground.png',True)]:
        scale=4
        image=Image.new('RGBA',(size*scale,size*scale),(8,9,13,0 if foreground else 255))
        # Skull is long: keep icon well within Android's circular and adaptive masks.
        height=int(size*scale*(.76 if not foreground else .64))
        width=int(height*228/322)
        png=cairosvg.svg2png(url=str(src),output_width=width,output_height=height)
        glyph=Image.open(io.BytesIO(png)).convert('RGBA')
        image.alpha_composite(glyph,((size*scale-width)//2,(size*scale-height)//2))
        if name=='ic_launcher_round.png':
            mask=Image.new('L',image.size,0);ImageDraw.Draw(mask).ellipse((0,0,image.width-1,image.height-1),fill=255);image.putalpha(mask)
        image.resize((size,size),Image.Resampling.LANCZOS).save(folder/name)
# Splash replaces the old upstream branding.
splash=Image.new('RGBA',(768,768),(8,9,13,255))
png=cairosvg.svg2png(url=str(src),output_width=232,output_height=328)
splash.alpha_composite(Image.open(io.BytesIO(png)).convert('RGBA'),(268,218))
splash.save(base/'drawable/splash.png')
print('GRIND MODE native icons and splash generated')
