
import sys
from importlib.util import spec_from_file_location, module_from_spec
from pathlib import Path

BASE = Path(__file__).parent
arquivo_backend = BASE / "back-ending" / "app.py"

spec = spec_from_file_location("caixa_backend", arquivo_backend)

if spec is None or spec.loader is None:
    raise ImportError("Não foi possível carregar o backend.")

backend = module_from_spec(spec)
sys.modules[spec.name] = backend
spec.loader.exec_module(backend)

app = backend.app
