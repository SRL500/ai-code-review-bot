from openai import AsyncOpenAI
from app.ai.providers.base import BaseLLMProvider, LLMResponse
from app.config import settings

class OpenAIProvider(BaseLLMProvider):
    def __init__(self):
        self.client = AsyncOpenAI(api_key=settings.OPENAI_API_KEY)
        self.model = settings.AI_MODEL
    
    async def complete(self, system: str, user: str, temperature: float = 0.1) -> LLMResponse:
        response = await self.client.chat.completions.create(
            model=self.model,
            messages=[
                {"role": "system", "content": system},
                {"role": "user", "content": user},
            ],
            temperature=temperature,
            response_format={"type": "json_object"},
        )
        msg = response.choices[0].message
        return LLMResponse(
            content=msg.content or "",
            model=self.model,
            input_tokens=response.usage.prompt_tokens,
            output_tokens=response.usage.completion_tokens,
        )