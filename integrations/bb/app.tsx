import { definePluginApp } from '@get-bb/plugin-sdk/app';
import { ContextTab } from './app/ContextTab';
import { ContextRow, ContextSegment, useContextSegmentVisible } from './app/ContextRow';

export default definePluginApp((app) => {
  app.slots.experimental_threadContextItem({
    id: 'context',
    title: 'Context',
    group: '3_context',
    order: 10,
    banner: { summary: ContextSegment, useVisible: useContextSegmentVisible },
    card: { row: ContextRow },
  });
  app.slots.experimental_tab({
    id: 'context',
    context: { kind: 'thread' },
    availability: 'action',
    title: 'Context',
    icon: 'highwater/gauge',
    layout: 'flush',
    component: ContextTab,
  });
});
