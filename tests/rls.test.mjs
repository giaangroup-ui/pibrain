// RLS PT: dữ liệu brain_items chỉ chủ sở hữu đọc/ghi được.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { makeDb, as, signup, rejects } from "./db.mjs";
const rows = async (db, uid, sql, p) => (await as(db, uid, sql, p)).rows;
let db, A, B, itemA;
before(async () => {
  db = await makeDb();
  A = await signup(db, "chu@example.com"); B = await signup(db, "nguoi-khac@example.com");
});
test("chủ tạo và đọc được dữ liệu của mình (owner mặc định = auth.uid())", async () => {
  const r = await rows(db, A, "insert into brain_items(kind, data) values ('contract', $1) returning id, owner", [{ entity: "GA", signed_value: 1000 }]);
  itemA = r[0].id; assert.equal(r[0].owner, A);
  assert.equal((await rows(db, A, "select * from brain_items")).length, 1);
});
test("người khác KHÔNG đọc được (select trả 0 dòng, kể cả lọc theo id)", async () => {
  assert.equal((await rows(db, B, "select * from brain_items")).length, 0);
  assert.equal((await rows(db, B, "select * from brain_items where id=$1", [itemA])).length, 0);
});
test("người khác KHÔNG sửa/xoá được", async () => {
  await as(db, B, "update brain_items set data='{\"x\":1}' where id=$1", [itemA]);
  await as(db, B, "delete from brain_items where id=$1", [itemA]);
  const r = await rows(db, A, "select data from brain_items where id=$1", [itemA]);
  assert.equal(r.length, 1); assert.equal(r[0].data.signed_value, 1000);
});
test("không chèn được bản ghi mang owner người khác", async () => {
  await rejects(as(db, B, "insert into brain_items(owner, kind, data) values ($1,'asset','{}')", [A]), /row-level security/);
});
test("chủ không thể chuyển bản ghi sang owner khác (trigger giữ owner)", async () => {
  await as(db, A, "update brain_items set owner=$2 where id=$1", [itemA, B]).catch(() => {});
  assert.equal((await rows(db, A, "select owner from brain_items where id=$1", [itemA]))[0].owner, A);
  assert.equal((await rows(db, B, "select * from brain_items")).length, 0);
});
test("anon bị chặn hoàn toàn", async () => {
  await rejects(as(db, null, "select * from brain_items"), /permission denied/);
  await rejects(as(db, null, "insert into brain_items(kind,data) values ('task','{}')"), /permission denied/);
});
test("kind lạ và data không phải object bị từ chối", async () => {
  await rejects(as(db, A, "insert into brain_items(kind,data) values ('hack','{}')"), /check/);
  await rejects(as(db, A, "insert into brain_items(kind,data) values ('task','[1]')"), /check/);
});
test("chủ sửa và xoá được bản ghi của mình", async () => {
  await as(db, A, "update brain_items set data='{\"entity\":\"GA\",\"signed_value\":2000}' where id=$1", [itemA]);
  assert.equal((await rows(db, A, "select data from brain_items where id=$1", [itemA]))[0].data.signed_value, 2000);
  await as(db, A, "delete from brain_items where id=$1", [itemA]);
  assert.equal((await rows(db, A, "select * from brain_items")).length, 0);
});
test("người dùng không TRUNCATE được bảng (TRUNCATE bỏ qua RLS)", async () => {
  await as(db, A, "insert into brain_items(kind,data) values ('task','{}')");
  await rejects(as(db, B, "truncate brain_items"), /permission denied/);
  assert.equal((await rows(db, A, "select * from brain_items")).length, 1);
});
