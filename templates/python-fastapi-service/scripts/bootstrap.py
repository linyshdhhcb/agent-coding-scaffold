from pathlib import Path
import os
import subprocess
import sys
import venv

root = Path(__file__).resolve().parents[1]
env = root / ".venv"
venv.EnvBuilder(with_pip=True).create(env)
python = env / ("Scripts/python.exe" if os.name == "nt" else "bin/python")
pip = [python, "-m", "pip", "install", "-c", "requirements-dev.txt"]
subprocess.run([*pip, "setuptools", "wheel", "build", "ruff", "pytest", "httpx", "fastapi", "uvicorn"], cwd=root, check=True)
subprocess.run([python, "-m", "pip", "install", "--no-build-isolation", "-e", "."], cwd=root, check=True)
subprocess.run([*pip, "mypy"], cwd=root, check=True)
