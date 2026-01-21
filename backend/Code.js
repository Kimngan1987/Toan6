/**
 * LMS Ngữ Văn 7 - Google Apps Script Backend API (Optimized v2)
 * 
 * Cải tiến:
 * - Smart Locking: Chỉ lock khi GHI (Create/Update/Delete), cho phép ĐỌC (Get) song song.
 * - Optimized Lookup: Chỉ tải cột ID khi tìm kiếm dòng để update/delete.
 * - Robust Error Handling: Xử lý lỗi JSON và input chặt chẽ hơn.
 */

// --- CẤU HÌNH SCHEMA ---
const SCHEMA = {
  Users: {
    headers: ['id', 'name', 'username', 'password', 'role', 'classId', 'dateOfBirth', 'parentPhoneNumber'],
    pk: 'id',
    jsonFields: []
  },
  Classes: {
    headers: ['id', 'name', 'teacherId', 'schoolYear', 'joinCode'],
    pk: 'id',
    jsonFields: []
  },
  Subjects: {
    headers: ['id', 'name', 'description'],
    pk: 'id',
    jsonFields: []
  },
  Topics: {
    headers: ['id', 'name', 'order', 'subjectId'],
    pk: 'id',
    jsonFields: []
  },
  Lessons: {
    headers: ['id', 'title', 'content', 'documentUrl', 'mediaType', 'status', 'topicId', 'isFree', 'duration'],
    pk: 'id',
    jsonFields: []
  },
  Assignments: {
    headers: ['id', 'title', 'description', 'lessonId', 'dueDate', 'maxPoints', 'type', 'rubric'],
    pk: 'id',
    jsonFields: []
  },
  Questions: {
    headers: ['id', 'text', 'type', 'options', 'answers', 'difficulty', 'topicId'],
    pk: 'id',
    jsonFields: ['options', 'answers']
  },
  Submissions: {
    headers: ['id', 'assignmentId', 'studentId', 'submittedAt', 'content', 'grade', 'feedback', 'status'],
    pk: 'id',
    jsonFields: []
  },
  Progress: {
    headers: ['id', 'studentId', 'lessonId', 'completed', 'completedAt'],
    pk: 'id',
    jsonFields: []
  },
  Announcements: {
    headers: ['id', 'title', 'content', 'authorId', 'createdAt', 'classId', 'targetAudience'],
    pk: 'id',
    jsonFields: []
  },
  GamificationProfiles: {
    headers: ['studentId', 'points', 'studyMinutes', 'earnedBadges', 'certificates'],
    pk: 'studentId',
    jsonFields: ['earnedBadges', 'certificates']
  }
};

// --- WEB APP HANDLERS ---

function doGet(e) {
  return responseJSON({
    status: 'online',
    message: 'LMS API v2 (Optimized) is running',
    timestamp: new Date().toISOString()
  });
}

function doPost(e) {
  // 1. Parse Request
  let request;
  try {
    if (!e.postData || !e.postData.contents) throw new Error("Missing POST body");
    request = JSON.parse(e.postData.contents);
  } catch (err) {
    return responseJSON({ ok: false, error: "Invalid JSON body" });
  }

  const { action, resource, payload } = request;

  if (!SCHEMA[resource]) {
    return responseJSON({ ok: false, error: `Resource '${resource}' not found.` });
  }

  // 2. Lock Strategy: CHỈ KHÓA KHI GHI (WRITE OPERATIONS)
  // Các lệnh đọc (getList, getOne) sẽ chạy song song -> Tăng tốc độ load trang
  const isWriteOp = ['create', 'update', 'delete', 'seed'].includes(action);
  let lock = null;

  if (isWriteOp) {
    lock = LockService.getScriptLock();
    // Đợi tối đa 5s. Nếu server bận quá thì báo lỗi ngay để client biết.
    if (!lock.tryLock(5000)) {
      return responseJSON({ ok: false, error: "Server is busy (Write Lock Timeout). Please try again." });
    }
  }

  try {
    let result = null;

    switch (action) {
      case 'getList':
        result = handleGetList(resource);
        break;
      case 'getOne':
        result = handleGetOne(resource, payload.id);
        break;
      case 'create':
        result = handleCreate(resource, payload);
        break;
      case 'update':
        result = handleUpdate(resource, payload);
        break;
      case 'delete':
        result = handleDelete(resource, payload.id);
        break;
      case 'seed':
        setupDatabase(); // Hàm này nằm trong utils, bạn có thể giữ nguyên logic cũ hoặc copy lại
        result = { message: "Database seeded" };
        break;
      default:
        throw new Error(`Unknown action: ${action}`);
    }

    return responseJSON({ ok: true, data: result });

  } catch (err) {
    return responseJSON({ ok: false, error: err.toString() });
  } finally {
    // 3. Giải phóng Lock nếu đã lấy
    if (lock) {
      lock.releaseLock();
    }
  }
}

// --- CRUD HANDLERS (OPTIMIZED) ---

function handleGetList(resource) {
  const sheet = getSheet(resource);
  const lastRow = sheet.getLastRow();
  
  if (lastRow <= 1) return []; // Chỉ có header hoặc trống

  // Lấy toàn bộ dữ liệu (trừ header)
  const data = sheet.getRange(2, 1, lastRow - 1, sheet.getLastColumn()).getValues();
  const config = SCHEMA[resource];
  const headers = config.headers;

  return data.map(row => {
    const item = {};
    headers.forEach((header, index) => {
      let value = row[index];
      
      // Tối ưu: Kiểm tra chuỗi trước khi parse JSON để tránh try-catch không cần thiết
      if (config.jsonFields.includes(header) && typeof value === 'string' && value.length > 1 && (value.startsWith('[') || value.startsWith('{'))) {
        try { value = JSON.parse(value); } catch (e) {}
      }
      // Chuyển Date object thành ISO string để thống nhất format
      if (value instanceof Date) {
        value = value.toISOString();
      }
      item[header] = value;
    });
    return item;
  });
}

function handleGetOne(resource, id) {
  // Với quy mô nhỏ (<5000 dòng), việc lấy list rồi find vẫn hiệu quả và code đơn giản
  const list = handleGetList(resource);
  const pk = SCHEMA[resource].pk;
  return list.find(item => item[pk] === id) || null;
}

function handleCreate(resource, payload) {
  const sheet = getSheet(resource);
  const config = SCHEMA[resource];
  
  // Tự tạo ID nếu thiếu (trừ bảng dùng khóa chính khác như studentId)
  if (config.pk === 'id' && !payload.id) {
    payload.id = `${resource.toLowerCase()}-${Date.now()}`;
  }

  const rowData = config.headers.map(header => {
    let value = payload[header];
    if (value === undefined || value === null) return '';
    if (config.jsonFields.includes(header)) {
      return JSON.stringify(value);
    }
    return value;
  });

  sheet.appendRow(rowData);
  return payload;
}

function handleUpdate(resource, payload) {
  const sheet = getSheet(resource);
  const config = SCHEMA[resource];
  const pk = config.pk;
  const idToUpdate = payload[pk];

  const headers = config.headers;
  const pkIndex = headers.indexOf(pk);
  if (pkIndex === -1) throw new Error(`PK ${pk} not found in headers`);

  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) throw new Error(`Record not found`);

  // TỐI ƯU HÓA: Chỉ tải cột ID để tìm dòng, thay vì tải cả bảng
  // getRange(row, col, numRows, numCols)
  const idColumnValues = sheet.getRange(2, pkIndex + 1, lastRow - 1, 1).getValues();
  
  let rowIndex = -1;
  for (let i = 0; i < idColumnValues.length; i++) {
    if (String(idColumnValues[i][0]) === String(idToUpdate)) {
      rowIndex = i + 2; // +2 vì mảng bắt đầu từ 0 và data bắt đầu từ dòng 2
      break;
    }
  }

  if (rowIndex === -1) {
    throw new Error(`Record with ${pk}=${idToUpdate} not found`);
  }

  // Đọc dữ liệu dòng hiện tại để merge (chỉ update trường có trong payload)
  const currentRowValues = sheet.getRange(rowIndex, 1, 1, headers.length).getValues()[0];
  
  const newRowValues = headers.map((header, idx) => {
    if (payload.hasOwnProperty(header)) {
      let value = payload[header];
      if (config.jsonFields.includes(header)) {
        return JSON.stringify(value);
      }
      return value;
    }
    return currentRowValues[idx];
  });

  // Ghi lại dòng đã sửa
  sheet.getRange(rowIndex, 1, 1, newRowValues.length).setValues([newRowValues]);
  
  // Trả về dữ liệu đã update
  const result = {};
  headers.forEach((h, i) => {
    let val = newRowValues[i];
    if (config.jsonFields.includes(h) && typeof val === 'string') {
        try { val = JSON.parse(val); } catch(e) {}
    }
    result[h] = val;
  });
  return result;
}

function handleDelete(resource, id) {
  const sheet = getSheet(resource);
  const config = SCHEMA[resource];
  const pk = config.pk;
  
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) throw new Error(`Record not found`);

  const headers = config.headers;
  const pkIndex = headers.indexOf(pk);
  
  // TỐI ƯU HÓA: Chỉ tải cột ID
  const idColumnValues = sheet.getRange(2, pkIndex + 1, lastRow - 1, 1).getValues();
  
  let rowIndex = -1;
  for (let i = 0; i < idColumnValues.length; i++) {
    if (String(idColumnValues[i][0]) === String(id)) {
      rowIndex = i + 2;
      break;
    }
  }

  if (rowIndex !== -1) {
    sheet.deleteRow(rowIndex);
    return { id: id, status: 'deleted' };
  }
  
  throw new Error(`Record not found`);
}

// --- UTILS ---

function getSheet(name) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    const headers = SCHEMA[name].headers;
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight("bold");
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function responseJSON(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function setupDatabase() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  for (const [name, config] of Object.entries(SCHEMA)) {
    let sheet = ss.getSheetByName(name);
    if (!sheet) {
        getSheet(name); // Tạo sheet nếu chưa có
        // Seed data mẫu cho Users nếu tạo mới
        if (name === 'Users') {
            const headers = config.headers;
            const sampleUser = ['user-admin', 'Quản trị viên', 'admin', '123456', 'teacher', '', '', ''];
            // Đảm bảo đúng số cột
            while(sampleUser.length < headers.length) sampleUser.push('');
            const sheet = ss.getSheetByName(name);
            sheet.appendRow(sampleUser);
        }
    }
  }
}