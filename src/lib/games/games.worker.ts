import { expose } from 'comlink';

import { createRepertoire } from './load-repertoire';
import { readLichessGames } from './read';

const api = { readLichessGames, reportPosition: createRepertoire() };
export type GamesApi = typeof api;

expose(api);
