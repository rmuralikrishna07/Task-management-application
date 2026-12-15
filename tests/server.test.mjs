import assert from 'node:assert/strict';
import test from 'node:test';
import { startServer } from '../server/app.mjs';

async function withTestServer(seed = false, fn) {
  const { server, db, port } = await startServer({
    port: 0,
    dbPath: ':memory:',
    seed,
  });
  const baseUrl = `http://127.0.0.1:${port}`;
  try {
    await fn({ baseUrl, db });
  } finally {
    await new Promise((resolve) => server.close(resolve));
    db.close();
  }
}

test('health endpoint returns ok', async () => {
  await withTestServer(false, async ({ baseUrl }) => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.ok, true);
  });
});

test('CRUD lifecycle: create, read, update status/subtasks, filter, delete', async () => {
  await withTestServer(false, async ({ baseUrl }) => {
    // 1. Create task
    const createRes = await fetch(`${baseUrl}/api/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Write integration tests',
        description: 'Cover REST API endpoints',
        status: 'todo',
        priority: 'high',
        category: 'QA',
        dueDate: '2026-12-20',
        subtasks: [
          { title: 'Test POST', completed: true },
          { title: 'Test PATCH', completed: false },
        ],
      }),
    });
    assert.equal(createRes.status, 201);
    const { task: created } = await createRes.json();
    assert.equal(created.title, 'Write integration tests');
    assert.equal(created.status, 'todo');
    assert.equal(created.priority, 'high');
    assert.equal(created.category, 'QA');
    assert.equal(created.subtasks.length, 2);
    assert.equal(created.activity.length, 1);

    // 2. Update status to done and check completedAt + activity log
    const patchRes = await fetch(`${baseUrl}/api/tasks/${created.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        status: 'done',
        priority: 'urgent',
        subtasks: created.subtasks.map((s) => ({ ...s, completed: true })),
      }),
    });
    assert.equal(patchRes.status, 200);
    const { task: updated } = await patchRes.json();
    assert.equal(updated.status, 'done');
    assert.equal(updated.priority, 'urgent');
    assert.ok(updated.completedAt);
    assert.ok(updated.subtasks.every((s) => s.completed));
    assert.ok(updated.activity.length >= 3);

    // 3. Filter by query & status
    const listRes = await fetch(`${baseUrl}/api/tasks?q=integration&status=done`);
    assert.equal(listRes.status, 200);
    const { tasks } = await listRes.json();
    assert.equal(tasks.length, 1);
    assert.equal(tasks[0].id, created.id);

    // 4. Stats endpoint reflects completion
    const statsRes = await fetch(`${baseUrl}/api/stats`);
    assert.equal(statsRes.status, 200);
    const stats = await statsRes.json();
    assert.equal(stats.total, 1);
    assert.equal(stats.completed, 1);
    assert.equal(stats.completionRate, 100);

    // 5. Delete task
    const delRes = await fetch(`${baseUrl}/api/tasks/${created.id}`, {
      method: 'DELETE',
    });
    assert.equal(delRes.status, 200);

    const missingRes = await fetch(`${baseUrl}/api/tasks/${created.id}`);
    assert.equal(missingRes.status, 404);
  });
});

test('validation rejects empty title, invalid status, and bad dueDate', async () => {
  await withTestServer(false, async ({ baseUrl }) => {
    const emptyTitle = await fetch(`${baseUrl}/api/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: '   ' }),
    });
    assert.equal(emptyTitle.status, 400);

    const badStatus = await fetch(`${baseUrl}/api/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Valid', status: 'archived' }),
    });
    assert.equal(badStatus.status, 400);

    const badDate = await fetch(`${baseUrl}/api/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Valid', dueDate: '12/20/2026' }),
    });
    assert.equal(badDate.status, 400);
  });
});

test('seeded database starts with initial tasks and bulk clear completed works', async () => {
  await withTestServer(true, async ({ baseUrl }) => {
    const listRes = await fetch(`${baseUrl}/api/tasks`);
    const { tasks } = await listRes.json();
    assert.ok(tasks.length >= 4);

    const clearRes = await fetch(`${baseUrl}/api/tasks/bulk-clear-completed`, {
      method: 'POST',
    });
    assert.equal(clearRes.status, 200);
    const { removedCount } = await clearRes.json();
    assert.ok(removedCount >= 1);

    const afterRes = await fetch(`${baseUrl}/api/tasks?status=done`);
    const afterBody = await afterRes.json();
    assert.equal(afterBody.tasks.length, 0);
  });
});
