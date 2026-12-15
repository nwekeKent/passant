import { expose } from 'comlink';

import { parseText } from './parse';

const api = { parseText };
export type ParserApi = typeof api;

expose(api);
