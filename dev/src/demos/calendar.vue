<script setup lang="ts">
import { ref, shallowRef } from 'vue';
import { MeiButton, MeiCalendar, toast, type CalendarEvent, type CalendarInboxItem } from '@mei/ui';

// 原创实现：对标 BoardUI Pro 的 Calendar，未使用其源码。示例数据为本演示自拟。
const at = (day: number, hour: number, minute = 0) => new Date(2026, 7, day, hour, minute);
const events = ref<CalendarEvent[]>([
  { id: 'e1', title: '晨跑', start: '2026-07-29', allDay: true, tone: 'lime' },
  { id: 'e2', title: '季度复盘', start: '2026-07-31', allDay: true, tone: 'lime' },
  { id: 'e3', title: '体检', start: at(3, 7, 30), tone: 'pink' },
  { id: 'e4', title: '产品周会', start: at(3, 10), end: at(3, 11), tone: 'blue', location: '3F 玉兰厅', meetingCode: 'bui-742-901', href: 'https://example.com/meet/bui-742-901', attendees: [{ name: '林晓' }, { name: '李明' }, { name: '赵一鸣' }] },
  { id: 'e5', title: '值班', start: at(4, 9), tone: 'orange' },
  { id: 'e6', title: '客户回访', start: at(6, 14, 30), tone: 'green' },
  { id: 'e7', title: '代码评审', start: at(7, 16), tone: 'violet' },
  { id: 'e8', title: '读书会', start: at(11, 19), tone: 'pink' },
  { id: 'e9', title: '面试 · 前端', start: at(12, 15), tone: 'violet', location: '线上', href: 'https://example.com/meet/front-0812' },
  { id: 'e10', title: '路演', start: at(14, 13), tone: 'blue' },
  { id: 'e11', title: '培训', start: at(18, 10), tone: 'green' },
  { id: 'e12', title: '团建', start: at(20, 11, 30), tone: 'pink', location: '青松营地', notes: '大巴 8:30 从公司门口出发，记得带防晒。' },
  { id: 'e13', title: '发布窗口', start: at(20, 13), end: at(20, 15), tone: 'violet', meetingCode: 'rel-2026-08' },
  { id: 'e14', title: '安全培训', start: at(20, 15, 30), tone: 'blue' },
  { id: 'e15', title: '周报', start: at(20, 17), tone: 'lime' },
  { id: 'e16', title: '续签合同', start: at(20, 18), tone: 'orange' },
  { id: 'e17', title: '上线演练', start: at(21, 20), tone: 'green' },
  { id: 'e18', title: '设计走查', start: at(25, 9, 15), tone: 'violet' },
  { id: 'e19', title: '生日会', start: at(27, 16), tone: 'pink' },
  { id: 'e20', title: '郊游', start: at(29, 9), tone: 'green' },
  { id: 'e21', title: '季度复盘', start: at(31, 14), tone: 'orange' },
  { id: 'e22', title: '发薪日', start: '2026-09-01', allDay: true, tone: 'lime' },
  { id: 'e23', title: '季度复盘', start: at(4, 10, 30), tone: 'green' },
]);

const inbox: CalendarInboxItem[] = [
  { id: 'i1', title: '产品周会改到 10:30', description: '林晓把时间往后挪了半小时，会议室不变。', time: '09:12', unread: true, eventId: 'e4' },
  { id: 'i2', title: '赵一鸣 接受了 团建', description: '「大巴 8:30 从公司门口出发」', time: '昨天', unread: true, eventId: 'e12' },
  { id: 'i3', title: '发布窗口已确认', description: '值班同学会在窗口开始前 30 分钟拉群。', time: '周一', eventId: 'e13' },
];
const notifications = ref(5);
const withFeed = ref(false);
const weekStartsOn = ref<0 | 1>(0);
const fixedWeeks = ref(false);

const date = ref(new Date(2026, 7, 1));
const last = ref('（还没操作）');
const say = (what: string) => {
  last.value = what;
};
const toastJoin = (event: CalendarEvent) => toast(`已加入：${event.title}`);
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">整月</h2>
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">
        每个日子是一张卡片，活动是贴在底部的彩色标签；超出可见数量上限（max-visible）的活动折进「N 更多」。点标签会挨着它弹出详情（时间、地点、与会者、会议码、加入按钮）。
      </p>
      <div class="flex flex-wrap items-center gap-4 rounded-3xl border border-border-button-default bg-background-secondary-default p-6">
        <MeiCalendar
          v-model:date="date"
          :events="events"
          :inbox="withFeed ? inbox : undefined"
          :notifications="withFeed ? inbox : notifications"
          :week-starts-on="weekStartsOn"
          :fixed-weeks="fixedWeeks"
          :today="new Date(2026, 7, 20)"
          @new-event="say('新建活动')"
          @open-notifications="say('打开通知')"
          @open-inbox="say('打开收件箱')"
          @select-day="(day) => say(`选中 ${day.getMonth() + 1}/${day.getDate()}`)"
          @join="toastJoin"
        />
      </div>
      <div class="mt-4 flex flex-wrap items-center gap-4 text-caption-1-regular text-text-tertiary">
        <MeiButton size="small" :variant="withFeed ? 'primary' : 'secondary'" @click="withFeed = !withFeed">{{ withFeed ? '铃铛和收件箱只发出事件' : '铃铛和收件箱显示订阅流' }}</MeiButton>
        <MeiButton size="small" :variant="weekStartsOn === 1 ? 'primary' : 'secondary'" @click="weekStartsOn = weekStartsOn === 1 ? 0 : 1">{{ weekStartsOn === 1 ? '周一开始' : '周日开始' }}</MeiButton>
        <MeiButton size="small" :variant="fixedWeeks ? 'primary' : 'secondary'" @click="fixedWeeks = !fixedWeeks">{{ fixedWeeks ? '固定六行' : '按需行数' }}</MeiButton>
        <span>{{ date.getFullYear() }}-{{ date.getMonth() + 1 }} · 最近操作：{{ last }}</span>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">放在窄栏里</h2>
      <div class="flex flex-wrap items-start gap-8">
        <div class="w-[520px] rounded-3xl border border-border-button-default bg-background-primary-default p-4">
          <MeiCalendar :events="events" :default-date="new Date(2026, 7, 1)" :max-visible="2" :today="new Date(2026, 7, 20)" :week-starts-on="1" fixed-weeks @new-event="say('窄栏新建活动')" />
        </div>
        <pre class="max-w-[360px] overflow-auto rounded-2xl bg-background-primary-default p-4 text-caption-1-regular text-text-secondary">{{ last }}</pre>
      </div>
    </section>
  </div>
</template>
