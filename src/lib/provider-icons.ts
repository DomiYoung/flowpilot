import anthropicIcon from "@/assets/icons/providers/anthropic.png";
import openaiIcon from "@/assets/icons/providers/openai.png";
import geminiIcon from "@/assets/icons/providers/gemini.png";
import qwenIcon from "@/assets/icons/providers/qwen.png";
import zhipuIcon from "@/assets/icons/providers/zhipu.png";
import copilotIcon from "@/assets/icons/providers/copilot.png";
import cursorIcon from "@/assets/icons/providers/cursor.png";
import kiroIcon from "@/assets/icons/providers/kiro.png";
import vertexIcon from "@/assets/icons/providers/vertex.png";

const PROVIDER_ICONS: Record<string, string> = {
  anthropic: anthropicIcon,
  openai: openaiIcon,
  codex: openaiIcon,
  gemini: geminiIcon,
  qwen: qwenIcon,
  zhipu: zhipuIcon,
  glm: zhipuIcon,
  copilot: copilotIcon,
  cursor: cursorIcon,
  kiro: kiroIcon,
  vertex: vertexIcon,
};

export function getProviderIcon(providerId: string): string | null {
  return PROVIDER_ICONS[providerId] ?? null;
}
