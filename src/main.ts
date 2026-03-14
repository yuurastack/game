import { Game } from './game/Game'

const app = document.getElementById('app') as HTMLDivElement
const uiRoot = document.getElementById('ui-root') as HTMLDivElement

const game = new Game(app, uiRoot)
game.start()
