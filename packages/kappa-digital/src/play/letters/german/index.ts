import type { Who } from '../../../village'
import type { Pen } from '../pen'
import { butterfly } from './butterfly'
import { cowgirl } from './cowgirl'
import { dragon } from './dragon'
import { turtle } from './turtle'

export const GERMAN_PENS: Record<Who, Pen> = { dragon, turtle, butterfly, cowgirl }
