from abc import ABC, abstractmethod
from dataclasses import dataclass
from typing import Any

@dataclass
class LLMResponse:
    content: str
    model: str
    input_tokens: int
    output_tokens: int

class BaseLLMProvider(ABC):
    @abstractmethod
    async def complete(self, system: str, user: str, temperature: float = 0.1) -> LLMResponse:
        pass