import type { Who } from '../../../village'
import type { Words } from '../chat'
import { butterfly } from './butterfly'
import { cowgirl } from './cowgirl'
import { dragon } from './dragon'
import { turtle } from './turtle'

export const GERMAN_VOICES: Record<Who, Words> = { dragon, turtle, butterfly, cowgirl }
