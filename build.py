import pathlib, zipfile
root = pathlib.Path(__file__).parent
with zipfile.ZipFile(root / "fxcopy.zip", "w", zipfile.ZIP_DEFLATED) as z:
    for f in sorted((root / "extension").iterdir()):
        z.write(f, f.name)
