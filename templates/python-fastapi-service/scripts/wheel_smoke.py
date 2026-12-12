from pathlib import Path
import os
import subprocess
import sys
import venv

run = Path(sys.argv[1]).resolve()
wheel, = (run / "wheels").glob("*.whl")
env = run / "clean"
venv.EnvBuilder(with_pip=True).create(env)
python = env / ("Scripts/python.exe" if os.name == "nt" else "bin/python")
subprocess.run([python, "-m", "pip", "install", "-c", str(Path(__file__).resolve().parents[1] / "requirements-dev.txt"), str(wheel)], cwd=run, check=True)
probe = """
import asyncio, json
from task_service.api import app
messages = []
async def send(event): messages.append(event)
async def receive(): return {'type':'http.request','body':b'','more_body':False}
scope = {'type':'http','asgi':{'version':'3.0'},'http_version':'1.1','method':'GET','scheme':'http','path':'/tasks','raw_path':b'/tasks','query_string':b'','headers':[],'client':('test',1),'server':('test',80)}
asyncio.run(app(scope,receive,send))
assert messages[0]['status']==200 and json.loads(messages[1]['body'])==[]
"""
subprocess.run([python, "-I", "-c", probe], cwd=run, check=True)
print("WHEEL_SMOKE_OK")
