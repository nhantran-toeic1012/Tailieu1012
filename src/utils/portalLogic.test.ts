import test from 'node:test';
import assert from 'node:assert/strict';
import {
  assignBatchIds,
  detectExternalPlatform,
  detectFileFormat,
  filterAndSortMaterials,
  formatBytes,
  generateMaterialsExport,
  generateNextId,
  getYouTubeEmbedUrl,
  isValidHttpUrl,
  parseTitleFromFilename,
  validateBackupPayload,
  validateMaterialInput,
} from './portalLogic';
import { FolderItem, MaterialItem } from '../types/portal';

test('detectFileFormat recognizes all requested TOEIC 1012 extensions', () => {
  assert.deepEqual(detectFileFormat('part1-drill.html').format, 'html');
  assert.deepEqual(detectFileFormat('ETS_Test_01.pdf').format, 'pdf');
  assert.deepEqual(detectFileFormat('Lesson_02.docx').extension, 'docx');
  assert.deepEqual(detectFileFormat('Vocab_Sheet.xlsx').extension, 'xlsx');
  assert.deepEqual(detectFileFormat('Grammar_Bank.tex').extension, 'tex');
  assert.deepEqual(detectFileFormat('track01.mp3').format, 'audio');
  assert.deepEqual(detectFileFormat('track02.wav').format, 'audio');
  assert.deepEqual(detectFileFormat('track03.m4a').format, 'audio');
  assert.deepEqual(detectFileFormat('guide.mp4').format, 'video');
  assert.equal(detectFileFormat('archive.zip').supported, false);
});

test('generateNextId and assignBatchIds avoid collisions and increment cleanly', () => {
  const existing = ['SL_01', 'SL_02', 'MR_01'];
  assert.equal(generateNextId('SL', existing), 'SL_03');
  assert.equal(generateNextId('P7', existing), 'P7_01');
  assert.deepEqual(assignBatchIds(3, 'SL', existing), ['SL_03', 'SL_04', 'SL_05']);
});

test('parseTitleFromFilename strips extension and normalizes separators', () => {
  assert.equal(
    parseTitleFromFilename('SL_01-Smart_Listening_Part1.html'),
    'SL 01 Smart Listening Part1',
  );
});

test('filterAndSortMaterials supports accent-insensitive Vietnamese search and folder/format filters', () => {
  const items: MaterialItem[] = [
    {
      uid: 'u1',
      id: 'SL_01',
      title: 'Luyện nghe Part 1 tranh tả người',
      folderId: 'f1',
      format: 'html',
      extension: 'html',
      mimeType: 'text/html',
      fileSize: 4096,
      sourceKind: 'blob',
      category: 'student',
      notes: '',
      createdAt: '2026-12-01T08:00:00.000Z',
      updatedAt: '2026-12-01T08:00:00.000Z',
    },
    {
      uid: 'u2',
      id: 'MR_05',
      title: 'Đọc hiểu Part 7 đoạn kép',
      folderId: 'f2',
      format: 'pdf',
      extension: 'pdf',
      mimeType: 'application/pdf',
      fileSize: 20480,
      sourceKind: 'blob',
      category: 'teacher_key',
      notes: 'Có giải thích chi tiết',
      createdAt: '2026-12-05T08:00:00.000Z',
      updatedAt: '2026-12-05T08:00:00.000Z',
    },
  ];

  const byAccentFreeSearch = filterAndSortMaterials(items, {
    folderId: 'all',
    format: 'all',
    searchQuery: 'luyen nghe',
    sortBy: 'newest',
  });
  assert.equal(byAccentFreeSearch.length, 1);
  assert.equal(byAccentFreeSearch[0].id, 'SL_01');

  const byIdSearch = filterAndSortMaterials(items, {
    folderId: 'all',
    format: 'pdf',
    searchQuery: 'MR_05',
    sortBy: 'id_asc',
  });
  assert.equal(byIdSearch.length, 1);
  assert.equal(byIdSearch[0].uid, 'u2');
});

test('validateMaterialInput rejects empty fields, duplicate IDs, and malformed URLs', () => {
  const existing = [{ uid: 'u1', id: 'SL_01' }];

  const dupResult = validateMaterialInput(
    { id: 'sl_01', title: 'Test', folderId: 'f1', sourceKind: 'blob' },
    existing,
  );
  assert.equal(dupResult.valid, false);
  assert.ok(dupResult.errors.id);

  const urlResult = validateMaterialInput(
    {
      id: 'SL_02',
      title: 'External Link',
      folderId: 'f1',
      sourceKind: 'link',
      externalUrl: 'not-a-url',
    },
    existing,
  );
  assert.equal(urlResult.valid, false);
  assert.ok(urlResult.errors.externalUrl);

  const okEdit = validateMaterialInput(
    { id: 'SL_01', title: 'Renamed', folderId: 'f1', sourceKind: 'blob' },
    existing,
    'u1',
  );
  assert.equal(okEdit.valid, true);
});

test('generateMaterialsExport outputs valid JSON and JS MATERIALS_DATA', () => {
  const folders: FolderItem[] = [
    { id: 'f1', name: 'Smart Listening', prefix: 'SL', createdAt: '2026-12-01T00:00:00Z' },
  ];
  const materials: MaterialItem[] = [
    {
      uid: 'u1',
      id: 'SL_01',
      title: 'Part 1 Drill',
      folderId: 'f1',
      format: 'html',
      extension: 'html',
      mimeType: 'text/html',
      fileName: 'part1.html',
      fileSize: 1024,
      sourceKind: 'blob',
      category: 'student',
      notes: '',
      createdAt: '2026-12-01T00:00:00Z',
      updatedAt: '2026-12-01T00:00:00Z',
    },
    {
      uid: 'u2',
      id: 'SL_02',
      title: 'Đáp án GV',
      folderId: 'f1',
      format: 'pdf',
      extension: 'pdf',
      mimeType: 'application/pdf',
      fileName: 'key.pdf',
      fileSize: 1024,
      sourceKind: 'blob',
      category: 'teacher_key',
      notes: '',
      createdAt: '2026-12-02T00:00:00Z',
      updatedAt: '2026-12-02T00:00:00Z',
    },
  ];

  const jsonOut = generateMaterialsExport(materials, folders, {
    format: 'json',
    baseUrl: 'https://toeic1012.github.io/materials',
    studentOnly: true,
  });
  const parsed = JSON.parse(jsonOut);
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].folder, 'Smart Listening');
  assert.equal(parsed[0].id, 'SL_01');
  assert.equal(parsed[0].url, 'https://toeic1012.github.io/materials/part1.html');

  const jsOut = generateMaterialsExport(materials, folders, {
    format: 'js',
    baseUrl: './materials',
    studentOnly: false,
  });
  assert.ok(jsOut.includes('const MATERIALS_DATA ='));
  assert.ok(jsOut.includes('"SL_02"'));
});

test('URL helpers, byte formatting, and backup validation behave deterministically', () => {
  assert.equal(isValidHttpUrl('https://toeic1012.github.io/test'), true);
  assert.equal(isValidHttpUrl('javascript:alert(1)'), false);
  assert.equal(detectExternalPlatform('https://toeic1012.github.io/app'), 'GitHub Pages');
  assert.equal(
    getYouTubeEmbedUrl('https://www.youtube.com/watch?v=abc123XYZ'),
    'https://www.youtube.com/embed/abc123XYZ',
  );
  assert.equal(formatBytes(0), '0 B');
  assert.equal(formatBytes(1536), '1.50 KB');

  const badBackup = validateBackupPayload({ hello: 'world' });
  assert.equal(badBackup.valid, false);

  const goodBackup = validateBackupPayload({
    version: 1,
    exportedAt: '2026-12-08T00:00:00Z',
    folders: [{ id: 'f1', name: 'Smart Listening', prefix: 'SL', createdAt: '2026-12-08T00:00:00Z' }],
    materials: [],
  });
  assert.equal(goodBackup.valid, true);
});

test('per-file key verification and teacher-key change protection work strictly', async () => {
  const {
    defaultAccessKeyForMaterial,
    generateRandomFileKey,
    validateFileKeyChange,
    verifyFileAccessKey,
    verifyTeacherMasterKey,
  } = await import('./portalLogic');

  assert.equal(defaultAccessKeyForMaterial('MR_01'), 'MR01-2026');
  assert.match(generateRandomFileKey('SL_01'), /^SL01-[A-Z0-9]{4}$/);

  assert.equal(verifyTeacherMasterKey('1012', '1012'), true);
  assert.equal(verifyTeacherMasterKey('0000', '1012'), false);

  assert.equal(verifyFileAccessKey('MR01-2026', 'MR01-2026'), true);
  assert.equal(verifyFileAccessKey('WRONG', 'MR01-2026'), false);

  const denied = validateFileKeyChange({
    teacherKeyInput: '9999',
    expectedTeacherKey: '1012',
    newFileKey: 'TOEIC-990',
  });
  assert.equal(denied.valid, false);
  assert.ok(denied.errors.teacherKey);

  const shortKey = validateFileKeyChange({
    teacherKeyInput: '1012',
    expectedTeacherKey: '1012',
    newFileKey: '12',
  });
  assert.equal(shortKey.valid, false);
  assert.ok(shortKey.errors.newFileKey);

  const allowed = validateFileKeyChange({
    teacherKeyInput: '1012',
    expectedTeacherKey: '1012',
    newFileKey: 'TOEIC-990',
  });
  assert.equal(allowed.valid, true);
});

test('Google Drive materials export Drive links and count storage breakdown accurately', async () => {
  const { buildSyncExportItems, countMaterialsByStorage } = await import('./portalLogic');
  const folders: FolderItem[] = [
    { id: 'f1', name: 'Master Reading', prefix: 'MR', createdAt: '2026-12-01T00:00:00Z' },
  ];
  const items: MaterialItem[] = [
    {
      uid: 'u-local',
      id: 'MR_01',
      title: 'Local PDF',
      folderId: 'f1',
      format: 'pdf',
      extension: 'pdf',
      mimeType: 'application/pdf',
      fileName: 'mr01.pdf',
      fileSize: 2048,
      sourceKind: 'blob',
      category: 'student',
      accessKey: 'MR01-2026',
      notes: '',
      createdAt: '2026-12-01T00:00:00Z',
      updatedAt: '2026-12-01T00:00:00Z',
    },
    {
      uid: 'u-drive',
      id: 'MR_02',
      title: 'Drive Video Lesson',
      folderId: 'f1',
      format: 'video',
      extension: 'mp4',
      mimeType: 'video/mp4',
      fileName: 'lesson.mp4',
      fileSize: 10485760,
      sourceKind: 'drive',
      driveFileId: 'drv_abc123',
      driveWebViewLink: 'https://drive.google.com/file/d/drv_abc123/view',
      category: 'student',
      accessKey: 'MR02-2026',
      notes: '',
      createdAt: '2026-12-02T00:00:00Z',
      updatedAt: '2026-12-02T00:00:00Z',
    },
    {
      uid: 'u-link',
      id: 'MR_03',
      title: 'External Quizlet',
      folderId: 'f1',
      format: 'link',
      extension: 'url',
      mimeType: 'text/uri-list',
      fileSize: 0,
      sourceKind: 'link',
      externalUrl: 'https://quizlet.com/toeic',
      category: 'student',
      accessKey: 'MR03-2026',
      notes: '',
      createdAt: '2026-12-03T00:00:00Z',
      updatedAt: '2026-12-03T00:00:00Z',
    },
  ];

  const stats = countMaterialsByStorage(items);
  assert.deepEqual(stats, {
    localCount: 1,
    localBytes: 2048,
    driveCount: 1,
    driveBytes: 10485760,
    linkCount: 1,
  });

  const exported = buildSyncExportItems(items, folders, {
    baseUrl: 'https://toeic1012.github.io/materials',
    studentOnly: true,
  });
  const driveExport = exported.find((x) => x.id === 'MR_02');
  assert.ok(driveExport);
  assert.equal(driveExport.url, 'https://drive.google.com/file/d/drv_abc123/view');
  assert.equal(driveExport.locked, true);
});

test('student access code batch generation, parsing, verification, and teacher protection work strictly', async () => {
  const {
    generateBatchStudentCodes,
    generateRandomStudentCode,
    parseBatchStudentCodesInput,
    validateBatchStudentCodeIssue,
    validateStudentCodeChange,
    verifyStudentAccessCode,
  } = await import('./portalLogic');

  assert.match(generateRandomStudentCode(), /^HV-[A-Z0-9]{4}$/);
  assert.match(generateRandomStudentCode('lop1'), /^LOP1-[A-Z0-9]{4}$/);

  const batch = generateBatchStudentCodes(5, ['HV1012'], 'HV');
  assert.equal(batch.length, 5);
  assert.equal(new Set(batch).size, 5);
  assert.equal(batch.includes('HV1012'), false);

  assert.deepEqual(
    parseBatchStudentCodesInput('HV-0001, HV-0002\nHV-0003; HV-0001'),
    ['HV-0001', 'HV-0002', 'HV-0003'],
  );

  assert.equal(verifyStudentAccessCode('HV-0002', ['HV1012', 'HV-0002']), true);
  assert.equal(verifyStudentAccessCode('WRONG', ['HV1012', 'HV-0002']), false);
  assert.equal(verifyStudentAccessCode('', ['HV1012']), false);

  const deniedBatch = validateBatchStudentCodeIssue({
    teacherCodeInput: '0000',
    expectedTeacherCode: '1012',
    codesToAdd: ['HV-NEW1', 'HV-NEW2'],
  });
  assert.equal(deniedBatch.valid, false);
  assert.ok(deniedBatch.errors.teacherCode);

  const allowedBatch = validateBatchStudentCodeIssue({
    teacherCodeInput: '1012',
    expectedTeacherCode: '1012',
    codesToAdd: batch,
  });
  assert.equal(allowedBatch.valid, true);

  const deniedWithoutTeacher = validateStudentCodeChange({
    teacherCodeInput: '0000',
    expectedTeacherCode: '1012',
    newStudentCode: 'HV-NEW1',
  });
  assert.equal(deniedWithoutTeacher.valid, false);
  assert.ok(deniedWithoutTeacher.errors.teacherCode);
});


