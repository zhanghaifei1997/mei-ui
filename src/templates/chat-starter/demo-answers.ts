/**
 * Ported from BoardUI 'components/application/agent-chat/demo-answers.ts' (MIT).
 *
 * 演示模式的回答脚本：没有模型时聊天界面说的话。界面、流式、历史记录的表现都和接了模型一样，只有内容是预设的。
 * 每条回答都会说明这是演示，免得被当成模型的输出。
 */

export interface DemoAnswer {
  match: RegExp;
  /** 回答正文之前先"想"的那一段。 */
  reasoning?: string;
  /** 回答正文之前演示一次工具调用。 */
  tool?: { name: string; input: unknown; output: unknown };
  reply: string;
}

const ANSWERS: DemoAnswer[] = [
  {
    match: /模板|这是什么|能做什么|介绍一下|关于|功能|meiui|starter|about/i,
    reasoning: '用户想了解这个聊天模板。我从它由什么组成、现在处于什么模式、怎么接真实模型三个方面来回答，先查一下文档里对它的说明。',
    tool: { name: '查询文档', input: { topic: 'chat-starter' }, output: { title: '聊天模板', pages: 3 } },
    reply:
      '这是 MeiUI 的聊天模板：一个带流式回复和历史记录的 Vue 对话界面，由 MeiUI 的基础组件搭成。现在处于演示模式，这段回答是预设的脚本。把它接到你自己的流式接口（传入 `backend`，或让 `/api/chat` 按流式契约返回分片），同一套界面就能和真实模型对话。',
  },
  {
    match: /产品更新|公告|发布说明|版本|更新日志|release|changelog|announcement/i,
    reasoning: '用户要一份产品更新。我按"上线了什么、怎么交付、怎么部署"三句话来组织。',
    reply:
      '用三句话写一份产品更新：本次上线了带历史记录的流式对话、一个仪表盘，以及登录和注册页面，全部由同一套基础组件搭成。每一块都以源码形式交付，没有任何部分锁在包里。它可以部署在任何环境，并使用你自己的模型密钥。（演示模式：这是预设回答，配置模型密钥后即可得到真实回答。）',
  },
  {
    match: /名字|起名|命名|取名|名称|name/i,
    reasoning: '用户想要产品名字。我围绕"日程、节奏、时间"三个意象各想两个，再挑出五个。',
    reply:
      '给日程类应用起五个名字：时序、节拍、日程线、日刻、循律。「时序」直说功能，「节拍」和「循律」带着节奏感，「日程线」和「日刻」像日历却不说破。（演示模式：接上模型后，我可以按你的产品来定制这些名字。）',
  },
  {
    match: /密钥|模型|接入|供应商|怎么连|key|api|provider|model/i,
    reasoning: '用户问怎么接入模型。我按"配置密钥、供应商怎么定、怎么指定模型"的顺序回答。',
    reply:
      '要接入真实模型，给提供流式接口的服务端配置一个环境变量（例如 AI_API_KEY），然后重启服务即可。供应商由密钥本身决定，OpenAI、Anthropic、DeepSeek、通义千问等都可用；想指定模型可以再设置 CHAT_MODEL。在此之前，我会一直处于演示模式，按预设脚本回答。',
  },
  {
    match: /你好|您好|嗨|哈喽|在吗|早上好|下午好|晚上好|hello|hi\b|hey/i,
    reply: '你好！我是演示助手，在配置模型密钥之前，会按一段简短的脚本回答。可以试试问我：这个模板能做什么，或者怎么接入模型密钥。',
  },
];

const FALLBACK =
  '现在是演示模式，我只能按预设脚本回答，而这个问题不在脚本里。在提供流式接口的服务端配置好模型密钥并重新部署后，这个对话就能正常回答了。你也可以先试试：这个模板能做什么，或者怎么接入模型密钥。';

/** 某条输入对应的脚本回答正文：命中匹配规则的那一条，否则是兜底。 */
export function pickDemoAnswer(prompt: string): string {
  return (ANSWERS.find((answer) => answer.match.test(prompt))?.reply ?? FALLBACK).trim();
}

/** 某条输入对应的整轮脚本：思考过程、工具调用与回答正文。 */
export function pickDemoTurn(prompt: string): DemoAnswer {
  return ANSWERS.find((answer) => answer.match.test(prompt)) ?? { match: /^$/, reply: FALLBACK };
}
