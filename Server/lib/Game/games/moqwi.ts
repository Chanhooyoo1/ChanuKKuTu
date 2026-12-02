/**
 * Rule the words! KKuTu Online
 * Copyright (C) 2017 JJoriping(op@jjo.kr)
 * 
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 */

import Const = require('../../const');
import { createQuizRule } from './jaqwi';

const moqwiRule = createQuizRule(Const.getVowels, false);
export const init = moqwiRule.init;
export const getTitle = moqwiRule.getTitle;
export const roundReady = moqwiRule.roundReady;
export const turnStart = moqwiRule.turnStart;
export const turnEnd = moqwiRule.turnEnd;
export const submit = moqwiRule.submit;
export const getScore = moqwiRule.getScore;
export const readyRobot = moqwiRule.readyRobot;
