import type { Knex } from 'knex';

const ADMIN_PASSWORD_HASH = '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy';

export async function seed(knex: Knex): Promise<void> {
  await knex.raw('PRAGMA foreign_keys = OFF');

  await knex('chapters').update({ current_version_id: null });

  await knex('authorizations').del();
  await knex('citations').del();
  await knex('review_records').del();
  await knex('version_snapshots').del();
  await knex('chapters').del();
  await knex('attachments').del();
  await knex('materials').del();
  await knex('users').del();

  await knex('users').insert([
    { id: 1, username: 'admin', password_hash: ADMIN_PASSWORD_HASH, name: '系统管理员', role: 'admin', email: 'admin@local.gov' },
    { id: 2, username: 'compiler', password_hash: ADMIN_PASSWORD_HASH, name: '张编纂', role: 'compiler', email: 'compiler@local.gov' },
    { id: 3, username: 'expert', password_hash: ADMIN_PASSWORD_HASH, name: '李专家', role: 'expert', email: 'expert@local.gov' },
    { id: 4, username: 'contributor', password_hash: ADMIN_PASSWORD_HASH, name: '王投稿', role: 'contributor', email: 'contributor@local.gov' },
  ]);

  await knex('materials').insert([
    {
      id: 1,
      title: '清代县衙老照片',
      type: 'photo',
      era: '清代光绪年间',
      location: '县城东大街',
      town: '城关镇',
      source: '家族收藏',
      description: '照片中可见清代县衙大门及衙役人员，约拍摄于1890年。',
      status: 'pending_compile',
      contributor_id: 4,
      auth_scope: 'internal',
    },
    {
      id: 2,
      title: '王氏族谱摘录',
      type: 'genealogy',
      era: '民国二十五年',
      location: '王家村',
      town: '李家镇',
      source: '王氏后人捐赠',
      description: '族谱记载王氏一族自明洪武年间迁居本地，历二十五世。',
      status: 'adopted',
      contributor_id: 4,
      auth_scope: 'full',
    },
    {
      id: 3,
      title: '地名变迁口述记录',
      type: 'placename',
      era: '1950-2020',
      location: '全境',
      source: '民政局档案',
      description: '记录全县32个自然村名的历史变迁及更名原因。',
      status: 'pending_review',
      contributor_id: 4,
      auth_scope: 'full',
    },
    {
      id: 4,
      title: '老匠人张师傅口述',
      type: 'oral',
      era: '民国-现代',
      location: '河西村',
      town: '河西镇',
      source: '采访记录',
      description: '张师傅讲述传统木作技艺及本地手工业发展历史。',
      status: 'draft',
      contributor_id: 4,
      auth_scope: 'limited',
    },
    {
      id: 5,
      title: '民国时期集市老照片',
      type: 'photo',
      era: '民国二十年',
      location: '南关集市',
      town: '城关镇',
      source: '档案馆藏',
      description: '记录了民国时期县城南关集市的繁华景象，可见各类商铺和行人。',
      status: 'adopted',
      contributor_id: 4,
      auth_scope: 'full',
    },
    {
      id: 6,
      title: '李氏族谱序',
      type: 'genealogy',
      era: '清道光年间',
      location: '李家大院',
      town: '李家镇',
      source: '李氏家族提供',
      description: '族谱序言记载李氏家族迁徙历史及家训家规。',
      status: 'pending_compile',
      contributor_id: 4,
      auth_scope: 'internal',
    },
  ]);

  await knex('chapters').insert([
    { id: 1, title: '第一卷 地理', content: '<p>本卷记载本地区地理环境、行政区划、自然资源等内容。</p>', parent_id: null, order_num: 1, status: 'draft', compiler_id: 2 },
    { id: 2, title: '第一章 疆域', content: '<p>本地区位于省境东南部，东邻东海，西接山区，南连平原，北靠丘陵。总面积约1200平方公里。</p><p>清代县衙位于县城东大街，是当时全县的政治中心。</p>', parent_id: 1, order_num: 1, status: 'draft', compiler_id: 2 },
    { id: 3, title: '第二章 地貌', content: '<p>境内地貌多样，以丘陵为主，约占总面积的60%。东南部为平原，西北部为山区。</p><p>境内地貌以丘陵为主，地势自西北向东南倾斜。</p>', parent_id: 1, order_num: 2, status: 'pending_review', compiler_id: 2 },
    { id: 4, title: '第二卷 人口', content: '<p>本卷记载本地区人口变迁、民族构成、姓氏分布等内容。</p>', parent_id: null, order_num: 2, status: 'draft', compiler_id: 2 },
    { id: 5, title: '第一章 人口源流', content: '<p>据王氏族谱记载，王氏一族自明洪武年间迁居本地，历二十五世，繁衍至今已有三千余人。</p>', parent_id: 4, order_num: 1, status: 'draft', compiler_id: 2 },
  ]);

  await knex('citations').insert([
    { id: 1, chapter_id: 2, material_id: 1, excerpt: '清代县衙位于县城东大街', location_in_chapter: '第一章第一段', created_by: 2 },
    { id: 2, chapter_id: 3, material_id: 2, excerpt: '境内地貌以丘陵为主', location_in_chapter: '第二章第二节', created_by: 2 },
    { id: 3, chapter_id: 5, material_id: 2, excerpt: '王氏一族自明洪武年间迁居本地', location_in_chapter: '第一章第一段', created_by: 2 },
  ]);

  await knex('review_records').insert([
    {
      id: 1,
      chapter_id: 3,
      reviewer_id: 3,
      status: 'approved',
      comments: '内容详实，引用规范，建议补充更多地质数据。',
      annotations: JSON.stringify([
        { id: 'a1', text: '丘陵为主', comment: '此处建议补充具体丘陵名称', startOffset: 12, endOffset: 16 },
      ]),
    },
  ]);

  await knex('version_snapshots').insert([
    {
      id: 1,
      chapter_id: 2,
      version_number: '1.0',
      title: '第一章 疆域',
      content: '<p>本地区位于省境东南部。</p>',
      created_by: 2,
      change_log: '初始版本',
    },
    {
      id: 2,
      chapter_id: 2,
      version_number: '1.1',
      title: '第一章 疆域',
      content: '<p>本地区位于省境东南部，东邻东海，西接山区。</p>',
      created_by: 2,
      change_log: '补充疆域四至描述',
    },
    {
      id: 3,
      chapter_id: 2,
      version_number: '1.2',
      title: '第一章 疆域',
      content: '<p>本地区位于省境东南部，东邻东海，西接山区，南连平原，北靠丘陵。总面积约1200平方公里。</p><p>清代县衙位于县城东大街，是当时全县的政治中心。</p>',
      created_by: 2,
      review_record_id: 1,
      change_log: '补充面积数据及历史沿革',
    },
  ]);

  await knex('authorizations').insert([
    {
      id: 1,
      material_id: 1,
      scope: 'internal',
      granted_by: 1,
      restrictions: '仅限内部编纂使用，不得公开传播',
    },
    {
      id: 2,
      material_id: 4,
      scope: 'limited',
      granted_by: 1,
      restrictions: '需征得口述人同意后方可引用',
    },
    {
      id: 3,
      material_id: 6,
      scope: 'internal',
      granted_by: 1,
      expire_date: '2026-12-31',
      restrictions: '授权期限至2026年底，到期需重新申请',
    },
  ]);

  await knex('chapters').where('id', 2).update({ current_version_id: 3 });

  await knex.raw('PRAGMA foreign_keys = ON');
}
