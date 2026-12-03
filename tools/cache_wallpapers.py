"""Refresh the high-resolution archive; requires Pillow."""
from pathlib import Path
import runpy
runpy.run_path(str(Path(__file__).with_name("upgrade_wallpapers.py")), run_name="__main__")
