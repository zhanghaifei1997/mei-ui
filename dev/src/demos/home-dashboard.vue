<script setup lang="ts">
import { ref } from 'vue';
import { MeiHomeDashboard, HOME_CUSTOMERS, toast, type DashboardNavItem, type HomeCustomer, type HomePurchase, type TemplatePerson } from '@mei/ui';
import { templateNav } from '../template-nav';

// 原创实现：对标 BoardUI Pro 的 Home Dashboard，未使用其源码。客户表归这里所有：内联改购买状态、删除都改这份列表。
const nav: DashboardNavItem[] = templateNav;
const customers = ref<HomeCustomer[]>(HOME_CUSTOMERS.map((row) => ({ ...row })));
const last = ref('（还没操作）');
const say = (what: string) => {
  last.value = what;
  toast(what, { duration: 1600 });
};
/** 购买状态的枚举值是英文 id，页面上显示中文 */
const PURCHASE_LABELS: Record<HomePurchase, string> = { Pending: '待处理', Completed: '已完成' };
const purchase = (row: HomeCustomer, value: HomePurchase) => {
  customers.value = customers.value.map((item) => (item.id === row.id ? { ...item, purchase: value } : item));
  say(`${row.name} 的购买状态改为${PURCHASE_LABELS[value]}`);
};
const remove = (row: HomeCustomer) => {
  customers.value = customers.value.filter((item) => item.id !== row.id);
  say(`删除 ${row.name}`);
};
const person = (who: TemplatePerson) => say(`查看 ${who.name}`);
</script>

<template>
  <div>
    <MeiHomeDashboard
      :nav-items="nav"
      :customers="customers"
      user="海飞"
      :crumbs="[{ label: 'MeiUI 团队' }, { label: '海飞' }, { label: '主页' }]"
      @create="say('新建工单')"
      @filter="say('筛选')"
      @notifications="say('通知')"
      @team="say('打开团队页')"
      @customer="(row) => say(`打开 ${row.name}`)"
      @person="person"
      @purchase="purchase"
      @remove="remove"
      @edit="(row) => say(`编辑 ${row.name}`)"
      @more="(row) => say(`${row.name} 的更多操作`)"
    />
    <p class="mt-4 text-caption-1-regular text-text-tertiary">最近操作：{{ last }}</p>
  </div>
</template>
