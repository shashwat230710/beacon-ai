import json
import os


class SourceManager:
    def __init__(self, sources_path: str):
        self.sources_path = sources_path

    def list_sources(self) -> list:
        if not os.path.exists(self.sources_path):
            return []
        with open(self.sources_path) as f:
            return json.load(f).get("sources", [])

    def enabled_sources(self) -> list:
        return [s for s in self.list_sources() if s.get("enabled")]
