"""Modèle interne : `modal deploy modele.py`. Application séparée pour garder l'instantané de démarrage entre deux mises à jour du site."""

import subprocess
import time

import modal

MODELE, VERSION = "cyankiwi/gemma-4-26B-A4B-it-qat-AWQ-INT4", "76373001e106330a6815f237ef00838c7fed9356"
ADRESSE = "http://127.0.0.1:8000"
OPTIONS = {
    "--revision": VERSION,
    "--served-model-name": "interne",
    "--host": "127.0.0.1",
    "--dtype": "bfloat16",
    "--max-model-len": "12288",
    "--max-num-seqs": "12",
    "--gpu-memory-utilization": "0.92",
    "--limit-mm-per-prompt": '{"image":1,"audio":0,"video":0}',
}

app = modal.App("candidatures-modele")
poids = modal.Volume.from_name("candidatures-modele", create_if_missing=True, version=2)
environnement = {"HF_HUB_CACHE": "/poids/hub", "VLLM_CACHE_ROOT": "/poids/vllm", "VLLM_SERVER_DEV_MODE": "1", "TORCH_CPP_LOG_LEVEL": "FATAL"}
calcul = modal.Image.debian_slim(python_version="3.13").uv_pip_install("vllm==0.36.0", "httpx").env(environnement)


@app.function(image=calcul, volumes={"/poids": poids}, timeout=1800, cpu=4)
def telecharger():
    from huggingface_hub import snapshot_download

    snapshot_download(MODELE, revision=VERSION)
    poids.commit()


def patienter(serveur, delai=900):
    import httpx

    for _ in range(delai // 3):
        if serveur.poll() is not None:
            raise RuntimeError("vLLM s'est arrêté au démarrage")
        try:
            return httpx.get(f"{ADRESSE}/health").raise_for_status()
        except httpx.HTTPError:
            time.sleep(3)
    raise TimeoutError("vLLM ne répond pas")


def demander(chemin, corps=None):
    import httpx

    reponse = httpx.post(f"{ADRESSE}{chemin}", json=corps, timeout=240)
    reponse.raise_for_status()
    return reponse.json() if corps else None


@app.cls(
    image=calcul,
    gpu="L4",
    cpu=2,
    memory=(16_384, 49_152),
    volumes={"/poids": poids},
    enable_memory_snapshot=True,
    experimental_options={"enable_gpu_snapshot": True},
    scaledown_window=30,
    max_containers=1,
    startup_timeout=1200,
    timeout=400,
)
@modal.concurrent(max_inputs=48)
class Interne:
    @modal.enter(snap=True)
    def charger(self):
        options = [morceau for paire in OPTIONS.items() for morceau in paire]
        self.serveur = subprocess.Popen(["vllm", "serve", MODELE, *options, "--enable-sleep-mode"])
        patienter(self.serveur)
        self.repondre([{"role": "user", "content": "Bonjour"}], {"type": "object", "properties": {"reponse": {"type": "string"}}})
        demander("/sleep?level=1")

    @modal.enter(snap=False)
    def reveiller(self):
        demander("/wake_up")

    @modal.method()
    def generer(self, conversation, schema):
        return self.repondre(conversation, schema)

    def repondre(self, conversation, schema):
        corps = {"model": "interne", "messages": conversation, "temperature": 0.1, "max_tokens": 4_000, "chat_template_kwargs": {"enable_thinking": False}}
        contrainte = {"type": "json_schema", "json_schema": {"name": "reponse", "schema": schema}}
        return demander("/v1/chat/completions", corps | {"response_format": contrainte})["choices"][0]["message"]["content"]

    @modal.exit()
    def arreter(self):
        self.serveur.terminate()
