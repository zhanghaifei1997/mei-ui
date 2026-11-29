// 演示站专用的虚拟模块：由 dev/vite.config.ts 的 devTokens 插件提供（theme.css 的语义令牌声明值）。
declare module 'virtual:mei-tokens' {
  const tokens: { light: Record<string, string>; dark: Record<string, string> };
  export default tokens;
}
