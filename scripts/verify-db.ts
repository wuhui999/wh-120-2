import db from '../api/db';

async function verifyDatabase() {
  try {
    const users = await db('users').select('id', 'username', 'name', 'role');
    console.log('=== 用户表 ===');
    console.table(users);

    const materials = await db('materials').select('id', 'title', 'type', 'status', 'contributor_id');
    console.log('\n=== 资料表 ===');
    console.table(materials);

    const chapters = await db('chapters').select('id', 'title', 'status', 'parent_id');
    console.log('\n=== 章节表 ===');
    console.table(chapters);

    const citations = await db('citations').select('id', 'chapter_id', 'material_id', 'excerpt');
    console.log('\n=== 引用表 ===');
    console.table(citations);

    const reviews = await db('review_records').select('id', 'chapter_id', 'reviewer_id', 'status');
    console.log('\n=== 审稿表 ===');
    console.table(reviews);

    const versions = await db('version_snapshots').select('id', 'chapter_id', 'version_number', 'change_log');
    console.log('\n=== 版本表 ===');
    console.table(versions);

    const auths = await db('authorizations').select('id', 'material_id', 'scope', 'restrictions');
    console.log('\n=== 授权表 ===');
    console.table(auths);

    console.log('\n数据库验证成功！');
    process.exit(0);
  } catch (error) {
    console.error('数据库验证失败:', error);
    process.exit(1);
  }
}

verifyDatabase();
