import express from 'express';
import matchController_getMatchByPoNumber from '../Controllers/getMatchByPo.js';

const router=express.Router();

router.get("/:poNumber",matchController_getMatchByPoNumber);

export default router; 
