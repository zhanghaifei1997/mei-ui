<script lang="ts">
/**
 * Ported from BoardUI 'components/application/settings/settings-storage.tsx' (MIT).
 * Figma sources: Board UI → "Upload file" (node 4105:25269, default),
 * "Upload in progress" (node 4107:27192) and the 100% complete frame
 * (node 4107:30456) — the settings modal's Storage page.
 *
 * Dropzone (533×164, radius/2xl):
 *   default    bg background/secondary, 2px DASHED border/checkbox/default,
 *              40px background/quaternary circle with a white 24px
 *              upload-cloud-2-line, "Drag and drop to upload or select"
 *              (Body 1/Medium, "select" in blue-500) over "PDF, JPG, PNG or
 *              XLSX (max 8 MB)" (Body 2/Regular, text/tertiary).
 *   uploading  bg white; the border becomes the progress indicator, plus a
 *              blue-400 badge straddling the top border with the percentage.
 *              See MeiFileUpload.
 *   complete   ring closed at 100%, copy "Uploaded successfully!" — held
 *              briefly, then everything transitions back to default and the
 *              file lands at the top of the table below.
 *
 * The table below is the BoardUI table recipe (same chrome as the
 * dashboard's customers table): toolbar with live filters/search, sortable
 * columns, row selection, per-row delete + a ⋮ dropdown, pagination. A new
 * row grows in from beneath the header; a deleted one plays the reverse
 * before it leaves the state.
 *
 * The upload itself is front-end-only (simulated progress, max 8 MB).
 */
import type { FileKind } from './mei-stored-file-icon.vue';
import { FILE_ICONS } from './mei-stored-file-icon.vue';
import type { SortKey, SortState } from './mei-sortable-header.vue';
import { formatDate } from '@/foundations/format';


export type { FileKind, SortKey, SortState };

export interface StoredFile {
  id: string;
  name: string;
  kind: FileKind;
  /** Display date, `2026/05/11`. */
  uploadedOn: string;
  /** Epoch-ish ordinal used for the Modified sort (bigger = newer). */
  uploadedStamp: number;
  sizeLabel: string;
  bytes: number;
  selected?: boolean;
}

const KIND_LABELS: Record<FileKind, string> = {
  document: '文档',
  spreadsheet: '表格',
  video: '视频',
};

const FILE_KINDS: FileKind[] = ['document', 'spreadsheet', 'video'];

export function kindForFile(name: string): FileKind {
  const ext = name.split('.').pop()?.toLowerCase() ?? '';
  if (ext === 'xlsx') return 'spreadsheet';
  if (['mp4', 'mov', 'webm'].includes(ext)) return 'video';
  return 'document';
}

/** mulberry32 — deterministic PRNG so the mock inventory is stable across renders (same recipe as the customers table). */
function makeRng(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const GENERATED_NAMES = ['发票', '合同', '工资表', '季度报告', '路演文稿', '预算方案', '入职培训视频', '团队合影', '会议纪要', '产品路线图'];

/** 1,262 files — the Figma toolbar's "已存储 / 共 1,262 个文件" is the real count of this inventory. The first five rows pin Figma's exact examples (names, dates, sizes, selection); the rest are generated. */
export const STORED_FILES: StoredFile[] = (() => {
  const pinned: Array<Omit<StoredFile, 'id' | 'uploadedStamp'>> = [
    { name: '发票 1', kind: 'document', uploadedOn: '2026/05/11', sizeLabel: '4 MB', bytes: 4 * 1024 * 1024 },
    { name: '工资表', kind: 'spreadsheet', uploadedOn: '2026/05/11', sizeLabel: '539 KB', bytes: 539 * 1024, selected: true },
    { name: '欢迎视频', kind: 'video', uploadedOn: '2026/05/11', sizeLabel: '36 MB', bytes: 36 * 1024 * 1024 },
    { name: '工资表', kind: 'spreadsheet', uploadedOn: '2026/05/11', sizeLabel: '539 KB', bytes: 539 * 1024, selected: true },
    { name: '发票 1', kind: 'document', uploadedOn: '2026/05/11', sizeLabel: '4 MB', bytes: 4 * 1024 * 1024 },
  ];

  const rng = makeRng(26);
  const pick = <T,>(arr: T[]): T => arr[Math.floor(rng() * arr.length)]!;
  const kinds: FileKind[] = ['document', 'document', 'spreadsheet', 'video'];
  const total = 1262;

  return Array.from({ length: total }, (_, i): StoredFile => {
    if (i < pinned.length) {
      return { ...pinned[i]!, id: `file-${i}`, uploadedStamp: total - i };
    }
    const kind = pick(kinds);
    const bytes = Math.floor(kind === 'video' ? (4 + rng() * 60) * 1024 * 1024 : 40 * 1024 + rng() * 7 * 1024 * 1024);
    const month = Math.floor(rng() * 5); // Jan–May 2026, before the pinned rows
    const day = 1 + Math.floor(rng() * 28);
    return {
      id: `file-${i}`,
      name: `${pick(GENERATED_NAMES)} ${1 + Math.floor(rng() * 40)}`,
      kind,
      uploadedOn: formatDate(new Date(2026, month, day), { style: 'short' }),
      uploadedStamp: total - i,
      sizeLabel: formatFileSize(bytes),
      bytes,
    };
  });
})();

const PER_PAGE = 6;
const ROW_EXIT_DURATION_MS = 225;

type RowAnimationPhase = 'idle' | 'entering' | 'exiting';

export interface SettingsStorageProps {}
</script>

<script setup lang="ts">
import { computed, onUnmounted, ref, shallowRef } from 'vue';
import MeiChip from '@/base/badges/mei-chip.vue';
import MeiCheckbox from '@/base/checkbox/mei-checkbox.vue';
import MeiFileUpload, { formatFileSize } from '@/base/file-upload/mei-file-upload.vue';
import MeiInputBase from '@/base/input/mei-input-base.vue';
import MeiPagination from '@/base/pagination/mei-pagination.vue';
import MeiSelect from '@/base/select/mei-select.vue';
import MeiSelectItem from '@/base/select/mei-select-item.vue';
import type { ListKey } from '@/aria/listbox/list-navigation';
import { useFormat } from '@/foundations/format';
import { RiDeleteBin6Line, RiSearchLine } from '@/icons/generated/index';
import { cx } from '@/utils/cx';
import MeiRowActionButton from './mei-row-action-button.vue';
import MeiRowMoreMenu from './mei-row-more-menu.vue';
import MeiSortableHeader from './mei-sortable-header.vue';
import MeiStoredFileIcon from './mei-stored-file-icon.vue';

defineOptions({ name: 'MeiSettingsStorage' });

const format = useFormat();

// The inventory is replaced wholesale on every change (as upstream's setState
// does), so a shallow ref is enough and 1,262 rows are never made reactive one by one.
const files = shallowRef<StoredFile[]>(STORED_FILES);
const selected = shallowRef<Set<string>>(new Set(STORED_FILES.filter((f) => f.selected).map((f) => f.id)));
const page = ref(1);
const kindFilter = ref('all');
const recency = ref<'newest' | 'oldest'>('newest');
const query = ref('');
const sort = ref<SortState>(null);
// The row that just arrived from the dropzone — its table row plays the
// grow-in entrance; cleared once the animation has run so pagination
// round-trips don't replay it.
const justAddedId = ref<string | null>(null);
const deletingIds = shallowRef<Set<string>>(new Set());
let justAddedTimer: ReturnType<typeof setTimeout> | undefined;
const deleteTimers = new Map<string, ReturnType<typeof setTimeout>>();

onUnmounted(() => {
  clearTimeout(justAddedTimer);
  for (const timer of deleteTimers.values()) clearTimeout(timer);
  deleteTimers.clear();
});

const onSort = (key: SortKey) => {
  const prev = sort.value;
  if (!prev || prev.key !== key) sort.value = { key, dir: 'asc' };
  else if (prev.dir === 'asc') sort.value = { key, dir: 'desc' };
  else sort.value = null;
};

const filtered = computed(() => {
  const q = query.value.trim().toLowerCase();
  const rows = files.value.filter((f) => (kindFilter.value === 'all' || f.kind === kindFilter.value) && (q === '' || f.name.toLowerCase().includes(q)));
  const currentSort = sort.value;
  if (currentSort) {
    const { key, dir } = currentSort;
    rows.sort((a, b) => {
      const cmp = key === 'name' ? a.name.localeCompare(b.name) : key === 'bytes' ? a.bytes - b.bytes : a.uploadedStamp - b.uploadedStamp;
      return dir === 'asc' ? cmp : -cmp;
    });
  } else {
    rows.sort((a, b) => (recency.value === 'newest' ? b.uploadedStamp - a.uploadedStamp : a.uploadedStamp - b.uploadedStamp));
  }
  return rows;
});

const totalPages = computed(() => Math.max(1, Math.ceil(filtered.value.length / PER_PAGE)));
const currentPage = computed(() => Math.min(page.value, totalPages.value));
const rows = computed(() => filtered.value.slice((currentPage.value - 1) * PER_PAGE, currentPage.value * PER_PAGE));

const selectedOnPage = computed(() => rows.value.filter((f) => selected.value.has(f.id)).length);
const allOnPageSelected = computed(() => rows.value.length > 0 && selectedOnPage.value === rows.value.length);
const someOnPageSelected = computed(() => selectedOnPage.value > 0 && !allOnPageSelected.value);

const toggleRow = (id: string, isSelected: boolean) => {
  const next = new Set(selected.value);
  if (isSelected) next.add(id);
  else next.delete(id);
  selected.value = next;
};

const toggleAllOnPage = (isSelected: boolean) => {
  const next = new Set(selected.value);
  for (const f of rows.value) {
    if (isSelected) next.add(f.id);
    else next.delete(f.id);
  }
  selected.value = next;
};

const phaseOf = (file: StoredFile): RowAnimationPhase =>
  deletingIds.value.has(file.id) ? 'exiting' : file.id === justAddedId.value ? 'entering' : 'idle';

const deleteFile = (id: string) => {
  if (deleteTimers.has(id)) return;
  deletingIds.value = new Set(deletingIds.value).add(id);
  deleteTimers.set(
    id,
    setTimeout(() => {
      files.value = files.value.filter((f) => f.id !== id);
      if (selected.value.has(id)) {
        const next = new Set(selected.value);
        next.delete(id);
        selected.value = next;
      }
      const stillDeleting = new Set(deletingIds.value);
      stillDeleting.delete(id);
      deletingIds.value = stillDeleting;
      deleteTimers.delete(id);
    }, ROW_EXIT_DURATION_MS),
  );
};

const onUploadComplete = (file: File) => {
  const now = new Date();
  const storedFile: StoredFile = {
    id: `upload-${now.getTime()}`,
    name: file.name.replace(/\.[^.]+$/, ''),
    kind: kindForFile(file.name),
    uploadedOn: format.date(now, 'short'),
    uploadedStamp: 10_000 + now.getTime() / 1000,
    sizeLabel: formatFileSize(file.size),
    bytes: file.size,
  };
  files.value = [storedFile, ...files.value];
  page.value = 1;
  justAddedId.value = storedFile.id;
  clearTimeout(justAddedTimer);
  justAddedTimer = setTimeout(() => (justAddedId.value = null), 700);
};

const resetPage = () => {
  page.value = 1;
};

const onKindFilter = (key: ListKey) => {
  kindFilter.value = String(key);
  resetPage();
};

const onRecency = (key: ListKey) => {
  recency.value = key === 'oldest' ? 'oldest' : 'newest';
  sort.value = null;
  resetPage();
};
</script>

<template>
  <!-- pt-2.5 gives the percentage badge (which straddles the dropzone's top border, overhanging 9.5px) headroom inside the modal's scroll clip. -->
  <div class="flex w-full flex-col gap-6 pt-2.5">
    <MeiFileUpload @upload-complete="onUploadComplete">
      <template #file-icon="{ file }"><MeiStoredFileIcon :kind="kindForFile(file.name)" /></template>
    </MeiFileUpload>

    <section class="flex w-full flex-col rounded-2xl border border-border-table pt-2 pb-3">
      <!-- Toolbar -->
      <div class="flex w-full flex-col items-start gap-3 px-3 py-1 sm:flex-row sm:items-center sm:justify-between">
        <div class="flex flex-col justify-center">
          <p class="text-body-medium whitespace-nowrap text-text-tertiary">存储位置</p>
          <p class="text-body-medium whitespace-nowrap text-text-primary">{{ format.number(filtered.length) }} 个文件</p>
        </div>
        <div class="flex items-center gap-2.5">
          <MeiSelect
            :model-value="kindFilter"
            aria-label="按文件类型筛选"
            class="shrink-0"
            @update:model-value="onKindFilter"
          >
            <MeiSelectItem id="all" text-value="文件类型">文件类型</MeiSelectItem>
            <MeiSelectItem v-for="kind in FILE_KINDS" :key="kind" :id="kind" :text-value="KIND_LABELS[kind]">{{ KIND_LABELS[kind] }}</MeiSelectItem>
          </MeiSelect>
          <MeiSelect
            :model-value="recency"
            aria-label="排序方式"
            class="shrink-0"
            @update:model-value="onRecency"
          >
            <MeiSelectItem id="newest" text-value="最近修改">最近修改</MeiSelectItem>
            <MeiSelectItem id="oldest" text-value="最早修改">最早修改</MeiSelectItem>
          </MeiSelect>
          <MeiInputBase
            aria-label="搜索文件"
            placeholder="搜索"
            :leading-icon="RiSearchLine"
            :value="query"
            field-class-name="w-[153px] rounded-full bg-background-secondary-default"
            class="text-body-medium"
            @input="query = ($event.target as HTMLInputElement).value; resetPage()"
          />
        </div>
      </div>

      <!-- Column headers -->
      <div class="mt-2 flex w-full items-center border-y border-separator-border bg-background-secondary-default ps-3">
        <div class="flex min-w-0 flex-1 items-center gap-2 py-2.5">
          <MeiCheckbox
            :is-selected="allOnPageSelected"
            :is-indeterminate="someOnPageSelected"
            aria-label="选择本页的全部文件"
            @change="toggleAllOnPage"
          />
          <MeiSortableHeader label="文件名" sort-key="name" :sort="sort" @sort="onSort" />
        </div>
        <div class="flex w-[150px] shrink-0 items-center px-3 py-2.5">
          <MeiSortableHeader label="上传时间" sort-key="uploadedOn" :sort="sort" @sort="onSort" />
        </div>
        <div class="flex w-[104px] shrink-0 items-center px-3 py-2.5">
          <MeiSortableHeader label="大小" sort-key="bytes" :sort="sort" @sort="onSort" />
        </div>
        <div class="flex w-[116px] shrink-0 items-center px-3 py-2.5">
          <span class="text-body-medium whitespace-nowrap text-text-tertiary">操作</span>
        </div>
      </div>

      <!-- Rows -->
      <div class="flex w-full flex-col ps-3">
        <template v-if="rows.length > 0">
          <!-- Shared row transition shell. Entry reveals a newly uploaded row from beneath the header; exit plays the structural reverse before the item is removed. -->
          <div
            v-for="file in rows"
            :key="file.id"
            :class="cx('grid grid-rows-[1fr]', phaseOf(file) === 'entering' && 'animate-row-grow-in', phaseOf(file) === 'exiting' && 'pointer-events-none animate-row-collapse-out')"
          >
            <div class="overflow-hidden">
              <div :class="cx(phaseOf(file) === 'entering' && 'animate-row-slide-in', phaseOf(file) === 'exiting' && 'animate-row-slide-out')">
                <div class="flex w-full items-center border-b border-separator-border">
                  <div class="flex min-w-0 flex-1 items-center gap-2 py-2.5">
                    <MeiCheckbox :is-selected="selected.has(file.id)" :aria-label="`选择 ${file.name}`" @change="toggleRow(file.id, $event)" />
                    <div class="flex min-w-0 items-center gap-2">
                      <MeiStoredFileIcon :kind="file.kind" />
                      <span class="truncate text-body-medium text-text-primary">{{ file.name }}</span>
                    </div>
                  </div>
                  <div class="flex w-[150px] shrink-0 items-center px-3 py-2.5">
                    <span class="text-body-medium whitespace-nowrap text-text-primary">{{ file.uploadedOn }}</span>
                  </div>
                  <div class="flex w-[104px] shrink-0 items-center px-3 py-2.5">
                    <MeiChip variant="subtle" color="gray">{{ file.sizeLabel }}</MeiChip>
                  </div>
                  <div class="flex w-[116px] shrink-0 items-center justify-end gap-2.5 px-3 py-2.5">
                    <span @click="deleteFile(file.id)">
                      <MeiRowActionButton :icon="RiDeleteBin6Line" label="删除文件" />
                    </span>
                    <MeiRowMoreMenu :name="file.name" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </template>
        <div v-else class="flex w-full items-center justify-center py-10 pe-3">
          <span class="text-body-medium text-text-tertiary">没有符合筛选条件的文件。</span>
        </div>
      </div>

      <!-- Pagination -->
      <div class="px-3 pt-3">
        <MeiPagination :page="currentPage" :total-pages="totalPages" @change="page = $event" />
      </div>
    </section>
  </div>
</template>
