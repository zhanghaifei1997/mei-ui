/* AgentAvatar：纸片质感的动画智能体头像（原创实现，对标 BoardUI Pro 的 AgentAvatar）。 */
export { default as MeiAgentAvatar } from './mei-agent-avatar.vue';
export type { AgentAvatarProps } from './mei-agent-avatar.vue';
export {
  AGENT_FACES,
  AGENT_LANGUAGES,
  AGENT_SPEECH_SPEEDS,
  AVATAR_COLORS,
  AVATAR_SHAPES,
  DEFAULT_AGENT_COLOR,
  DEFAULT_AGENT_FACE,
  DEFAULT_AGENT_PROFILE,
  DEFAULT_AGENT_SHAPE,
  FOLD_CONFIG,
  agentFace,
  agentProfile,
  agentVoices,
  avatarPaper,
  avatarShape,
  foldLayers,
  speakAgentText,
} from './avatar-shapes';
export type {
  AgentAvatarConfig,
  AgentBrow,
  AgentEye,
  AgentFace,
  AgentFaceAnchor,
  AgentFaceSpec,
  AgentFoldShape,
  AgentLanguage,
  AgentLookAt,
  AgentMouthKind,
  AgentProfile,
  AgentShape,
  AgentSpeechSpeed,
  AvatarColorSpec,
  AvatarShapeSpec,
} from './avatar-shapes';
