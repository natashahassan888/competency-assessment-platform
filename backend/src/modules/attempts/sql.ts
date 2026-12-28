import { Worker } from 'node:worker_threads';
// Run only a restricted read-only SELECT against throwaway fixtures.
// User text is passed as data. It is never evaluated as JavaScript or sent to PostgreSQL.
export async function checkSQL(query: string): Promise<boolean> {
  if (
    !/^select\s+[\w\s(),.]+$/i.test(query.trim().replace(/;$/, '')) ||
    query.length > 350 ||
    /\b(with|join|pragma|sqlite_master|load_extension|randomblob|zeroblob|printf|format)\b/i.test(query)
  )
    return false;
  return new Promise((resolve) => {
    const worker = new Worker(
      `
 const {workerData,parentPort}=require('node:worker_threads')
 const {DatabaseSync}=require('node:sqlite')
 const db=new DatabaseSync(':memory:')
 db.exec('CREATE TABLE reports(region TEXT,total INTEGER)')
 for(const [a,b,c] of [[42,61,35],[21,7,68],[80,54,49]]){
 db.exec('DELETE FROM reports')
 for(const [index,name] of ['North','South','West'].entries())
 db.prepare('INSERT INTO reports VALUES (?,?)').run(name,[a,b,c][index])
 const rows=db.prepare(workerData).all()
 const target=['North','South','West'][[a,b,c].indexOf(Math.max(a,b,c))]
 if(rows.length!==1 || Object.values(rows[0]).length!==1 || Object.values(rows[0])[0]!==target)throw Error()
 }
 parentPort.postMessage(true)
 `,
      {
        eval: true,
        workerData: query,
        resourceLimits: { maxOldGenerationSizeMb: 32 },
      },
    );
    const finish = (ok: boolean) => {
      clearTimeout(timer);
      void worker.terminate();
      resolve(ok);
    };
    const timer = setTimeout(() => finish(false), 2000);
    worker.once('message', () => finish(true));
    worker.once('error', () => finish(false));
  });
}
