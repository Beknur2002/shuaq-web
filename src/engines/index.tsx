import type { ComponentType } from 'react';
import type { EngineId, EngineProps } from '../types';
import { Find, Match, Sequence, Sort } from './choice';
import { Breath, CauseEffect, PathTrace, StopGo } from './motion';
import { Checkin, Communicator, Lesson, Schedule, Story, Task } from './tools';

// Каждый движок принимает свой тип конфига; реестр хранит их под общим типом.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const ENGINES: Record<EngineId, ComponentType<EngineProps<any>>> = {
  G01: Sort,
  G03: Match,
  G04: Sequence,
  G05: Find,
  G06: StopGo,
  G08: PathTrace,
  G10: Breath,
  G11: Match, // «Слушай и выбери» = сопоставление с устной инструкцией
  G12: CauseEffect,
  T01: Communicator,
  T02: Story,
  T03: Schedule,
  T04: Task,
  T05: Lesson,
  T06: Checkin,
};
