"""Explicit one-time download. No model retrieval during rendering."""
import hashlib, urllib.request
from pathlib import Path

root=Path(__file__).resolve().parent
(root/'models').mkdir(exist_ok=True)
for line in (root/'models.sha256').read_text().splitlines():
    digest,name=line.split()
    target=root/name
    if target.exists():
        if hashlib.sha256(target.read_bytes()).hexdigest()!=digest:
            raise ValueError(f'Unexpected existing file {target}')
        continue
    url='https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/'+target.name
    with urllib.request.urlopen(url,timeout=120) as response:
        data=response.read(130_000_000)
    if hashlib.sha256(data).hexdigest()!=digest: raise ValueError('Model checksum mismatch')
    with target.open('xb') as f: f.write(data)
print('Verified Kokoro voice and model files')
