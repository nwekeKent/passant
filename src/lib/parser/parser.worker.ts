import { expose } from 'comlink';

import { parseText } from './parse';
import { readSection } from './section';

const api = { parseText, readSection };
export type ParserApi = typeof api;

expose(api);
