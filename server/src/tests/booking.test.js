import test from "node:test";
import assert from "node:assert/strict";
import {statusTransitions} from "../models/Booking.js";
test("booking status lifecycle has terminal states",()=>{
 assert.deepEqual(statusTransitions.Completed,[]);
 assert.deepEqual(statusTransitions.Cancelled,[]);
 assert.ok(statusTransitions.Requested.includes("Accepted"));
 assert.ok(statusTransitions["In Progress"].includes("Completed"));
 assert.ok(!statusTransitions.Completed.includes("Cancelled"));
 assert.ok(!statusTransitions.Requested.includes("Completed"));
});