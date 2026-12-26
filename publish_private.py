"""Publish the packaged source only to a new private GitHub repository."""
import subprocess, pathlib, json, hashlib, tempfile, shutil
def run(*args, cwd=None):
    return subprocess.check_output(args,cwd=cwd,text=True).strip()
root=pathlib.Path(__file__).resolve().parent
account=run('gh','api','--hostname','github.com','user','--jq','.login')
name=account+'/explainer-video-local'
with tempfile.TemporaryDirectory() as temp:
    for line in (root/'source.sha256').read_text().splitlines():
        digest,rel=line.split('  ',1)
        src=(root/rel).resolve()
        if not src.is_relative_to(root) or '..' in pathlib.Path(rel).parts or pathlib.Path(rel).is_absolute(): raise ValueError(rel)
        data=src.read_bytes()
        if hashlib.sha256(data).hexdigest()!=digest: raise ValueError('Changed file '+rel)
        dest=pathlib.Path(temp)/rel
        dest.parent.mkdir(parents=True,exist_ok=True)
        dest.write_bytes(data)
    shutil.copy(root/'source.sha256',temp)
    def git(*args): return run('git',*args,cwd=temp)
    git('init','-b','main')
    git('add','-f','.')
    git('-c','user.name='+account,'-c','user.email='+account+'@users.noreply.github.com','commit','-m','Add local explainer skill')
    run('gh','api','--hostname','github.com','-X','POST','user/repos','-f','name=explainer-video-local','-F','private=true')
    def check():
        info=json.loads(run('gh','api','--hostname','github.com','repos/'+name))
        if info['full_name']!=name or info['visibility']!='private': raise RuntimeError('Private repository required')
    check()
    git('-c','credential.helper=','-c','credential.helper=!gh auth git-credential','push','https://github.com/'+name+'.git','main')
    check()
    print('Private repository https://github.com/'+name)
