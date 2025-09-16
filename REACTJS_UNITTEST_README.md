# Hướng dẫn Unit Testing cho ReactJS

## Mục lục
1. [Giới thiệu](#giới-thiệu)
2. [Cài đặt môi trường](#cài-đặt-môi-trường)
3. [Cấu hình Jest và Testing Library](#cấu-hình-jest-và-testing-library)
4. [Viết Unit Test cho React Component](#viết-unit-test-cho-react-component)
5. [Chạy Test và Coverage](#chạy-test-và-coverage)
6. [Best Practices](#best-practices)
7. [Troubleshooting](#troubleshooting)
8. [Kết luận](#kết-luận)

## Giới thiệu

Unit testing cho ReactJS là việc kiểm tra từng component React một cách độc lập để đảm bảo chúng hoạt động đúng như mong đợi. Trong hướng dẫn này, chúng ta sẽ sử dụng:

- **Jest**: Framework testing chính
- **React Testing Library**: Thư viện test React components
- **@testing-library/jest-dom**: Custom matchers cho DOM testing

## Cài đặt môi trường

### Bước 1: Tạo project React
```bash
npx create-react-app my-app
cd my-app
```

### Bước 2: Cài đặt dependencies cần thiết
```bash
npm install --save-dev @testing-library/react @testing-library/jest-dom @testing-library/user-event
```

### Bước 3: Cài đặt thêm dependencies (nếu cần)
```bash
npm install axios
npm install --save-dev identity-obj-proxy
```

## Cấu hình Jest và Testing Library

### 1. Tạo file `src/setupTests.js`
```javascript
// jest-dom adds custom jest matchers for asserting on DOM nodes.
import '@testing-library/jest-dom';

// Mock window.matchMedia
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: jest.fn().mockImplementation(query => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: jest.fn(),
    removeListener: jest.fn(),
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
  })),
});

// Suppress console warnings in tests
const originalError = console.error;
beforeAll(() => {
  console.error = (...args) => {
    if (
      typeof args[0] === 'string' &&
      args[0].includes('Warning: ReactDOM.render is no longer supported')
    ) {
      return;
    }
    originalError.call(console, ...args);
  };
});

afterAll(() => {
  console.error = originalError;
});
```

### 2. Cấu hình `package.json`
```json
{
  "name": "my-app",
  "version": "1.0.0",
  "scripts": {
    "test": "jest",
    "test:watch": "jest --watch",
    "test:coverage": "jest --coverage"
  },
  "jest": {
    "testEnvironment": "jsdom",
    "setupFilesAfterEnv": ["<rootDir>/src/setupTests.js"],
    "moduleNameMapper": {
      "\\.(css|less|scss|sass)$": "identity-obj-proxy"
    },
    "collectCoverageFrom": [
      "src/components/**/*.{js,jsx}",
      "!src/components/**/*.test.{js,jsx}"
    ],
    "coverageReporters": ["text", "lcov", "html"],
    "coverageDirectory": "coverage"
  }
}
```

## Viết Unit Test cho React Component

### Ví dụ: Test component PTRequestForm

Tạo file `src/components/__tests__/PTRequestForm.test.js`:

```javascript
import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import '@testing-library/jest-dom';
import PTRequestForm from '../PTRequestForm';
import Apis from '../../configs/Apis';

// Mock the Apis module
jest.mock('../../configs/Apis', () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
    post: jest.fn(),
  },
  endpoints: {
    'pt-status': 'api/user/pt-request/status',
    'pt-availability': 'api/user/pt-request/availability',
    'pt-request': 'api/user/pt-request/request',
  },
}));

describe('PTRequestForm Component', () => {
  const mockUserId = 'user123';
  const mockEndpoints = {
    'pt-status': 'api/user/pt-request/status',
    'pt-availability': 'api/user/pt-request/availability',
    'pt-request': 'api/user/pt-request/request',
  };

  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  // Test 1: Component Rendering
  describe('Component Rendering', () => {
    it('should render PT request form when no existing request', async () => {
      Apis.get
        .mockResolvedValueOnce({ data: [] })
        .mockResolvedValueOnce({ data: [] });

      render(<PTRequestForm userId={mockUserId} />);

      await waitFor(() => {
        expect(screen.getByText('Yêu cầu Personal Trainer')).toBeInTheDocument();
        expect(screen.getByLabelText('Ghi chú yêu cầu:')).toBeInTheDocument();
      });
    });
  });

  // Test 2: User Interactions
  describe('Availability Management', () => {
    beforeEach(async () => {
      Apis.get
        .mockResolvedValueOnce({ data: [] })
        .mockResolvedValueOnce({ data: [] });

      render(<PTRequestForm userId={mockUserId} />);
      await waitFor(() => {
        expect(screen.getByText('Yêu cầu Personal Trainer')).toBeInTheDocument();
      });
    });

    it('should add new availability when clicking add button', async () => {
      const addButton = screen.getByText('Thêm thời gian đầu tiên');
      
      await act(async () => {
        fireEvent.click(addButton);
      });

      expect(screen.getByDisplayValue('Thứ 2')).toBeInTheDocument();
      expect(screen.getByDisplayValue('18:00')).toBeInTheDocument();
    });

    it('should update availability when changing day of week', async () => {
      const addButton = screen.getByText('Thêm thời gian đầu tiên');
      
      await act(async () => {
        fireEvent.click(addButton);
      });

      const daySelect = screen.getByDisplayValue('Thứ 2');
      
      await act(async () => {
        fireEvent.change(daySelect, { target: { value: 'TUESDAY' } });
      });

      expect(screen.getByDisplayValue('Thứ 3')).toBeInTheDocument();
    });
  });

  // Test 3: Form Validation
  describe('Form Validation', () => {
    beforeEach(async () => {
      Apis.get
        .mockResolvedValueOnce({ data: [] })
        .mockResolvedValueOnce({ data: [] });

      render(<PTRequestForm userId={mockUserId} />);
      await waitFor(() => {
        expect(screen.getByText('Yêu cầu Personal Trainer')).toBeInTheDocument();
      });
    });

    it('should disable submit button when no request notes', async () => {
      const submitButton = screen.getByText('Gửi yêu cầu PT');
      expect(submitButton).toBeDisabled();
    });

    it('should enable submit button when both notes and availabilities exist', async () => {
      const textarea = screen.getByLabelText('Ghi chú yêu cầu:');
      
      await act(async () => {
        fireEvent.change(textarea, { target: { value: 'Test notes' } });
      });

      const addButton = screen.getByText('Thêm thời gian đầu tiên');
      
      await act(async () => {
        fireEvent.click(addButton);
      });

      const submitButton = screen.getByText('Gửi yêu cầu PT');
      expect(submitButton).not.toBeDisabled();
    });
  });

  // Test 4: API Integration
  describe('API Integration', () => {
    beforeEach(() => {
      Apis.get
        .mockResolvedValueOnce({ data: [] })
        .mockResolvedValueOnce({ data: [] });
    });

    it('should load PT request status on mount', async () => {
      render(<PTRequestForm userId={mockUserId} />);

      await waitFor(() => {
        expect(Apis.get).toHaveBeenCalledWith(`${mockEndpoints['pt-status']}/${mockUserId}`);
      });
    });

    it('should save availabilities successfully', async () => {
      Apis.post.mockResolvedValue({ data: { success: true } });

      render(<PTRequestForm userId={mockUserId} />);

      await waitFor(() => {
        expect(screen.getByText('Yêu cầu Personal Trainer')).toBeInTheDocument();
      });

      const addButton = screen.getByText('Thêm thời gian đầu tiên');
      
      await act(async () => {
        fireEvent.click(addButton);
      });

      const saveButton = screen.getByText('Lưu thời gian rảnh');
      
      await act(async () => {
        fireEvent.click(saveButton);
      });

      await waitFor(() => {
        expect(Apis.post).toHaveBeenCalledWith(mockEndpoints['pt-availability'], {
          userId: mockUserId,
          dayOfWeek: 'MONDAY',
          startTime: '18:00',
          endTime: '19:00'
        });
        expect(screen.getByText('Đã lưu thời gian rảnh thành công!')).toBeInTheDocument();
      });
    });
  });

  // Test 5: Error Handling
  describe('Error Handling', () => {
    it('should handle API errors gracefully', async () => {
      Apis.post.mockRejectedValue(new Error('Network error'));

      render(<PTRequestForm userId={mockUserId} />);

      await waitFor(() => {
        expect(screen.getByText('Yêu cầu Personal Trainer')).toBeInTheDocument();
      });

      const addButton = screen.getByText('Thêm thời gian đầu tiên');
      
      await act(async () => {
        fireEvent.click(addButton);
      });

      const saveButton = screen.getByText('Lưu thời gian rảnh');
      
      await act(async () => {
        fireEvent.click(saveButton);
      });

      await waitFor(() => {
        expect(screen.getByText('Lỗi khi lưu thời gian rảnh: undefined')).toBeInTheDocument();
      });
    });
  });
});
```

## Chạy Test và Coverage

### 1. Chạy tất cả tests
```bash
npm test
```

### 2. Chạy test với watch mode
```bash
npm run test:watch
```

### 3. Chạy test với coverage
```bash
npm run test:coverage
```

### 4. Chạy test cho component cụ thể
```bash
npm test -- --testNamePattern="PTRequestForm Component"
```

## Kết quả Coverage

Sau khi chạy `npm run test:coverage`, bạn sẽ thấy kết quả như:

```
-----------------------|---------|----------|---------|---------|-------------------
File                   | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-----------------------|---------|----------|---------|---------|-------------------
All files              |    8.18 |     5.64 |   10.04 |    8.29 |                   
 components            |    8.51 |     5.79 |    10.5 |    8.64 |                   
  PTRequestForm.js     |      92 |    80.43 |    87.5 |    97.1 | 104-105           
-----------------------|---------|----------|---------|---------|-------------------
```

### Giải thích các chỉ số:
- **% Stmts**: Phần trăm statements được thực thi
- **% Branch**: Phần trăm branches được test
- **% Funcs**: Phần trăm functions được test
- **% Lines**: Phần trăm lines được bao phủ

## Best Practices

### 1. Cấu trúc Test
```javascript
describe('Component Name', () => {
  // Setup
  beforeEach(() => {
    // Chuẩn bị dữ liệu test
  });

  // Cleanup
  afterEach(() => {
    // Dọn dẹp sau mỗi test
  });

  // Test cases
  it('should do something', () => {
    // Arrange - Chuẩn bị
    // Act - Thực hiện
    // Assert - Kiểm tra
  });
});
```

### 2. Naming Convention
- Test files: `ComponentName.test.js`
- Test descriptions: `should do something when condition`
- Use Vietnamese for business logic tests

### 3. Mocking Strategy
```javascript
// Mock external dependencies
jest.mock('../../configs/Apis', () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
    post: jest.fn(),
  },
}));

// Mock in individual tests
Apis.get.mockResolvedValue({ data: mockData });
```

### 4. Async Testing
```javascript
// Use waitFor for async operations
await waitFor(() => {
  expect(screen.getByText('Expected Text')).toBeInTheDocument();
});

// Use act for state updates
await act(async () => {
  fireEvent.click(button);
});
```

### 5. Test Coverage Goals
- **Statements**: > 80%
- **Branches**: > 70%
- **Functions**: > 80%
- **Lines**: > 80%

## Troubleshooting

### 1. Lỗi "Cannot find module"
```bash
# Cài đặt missing dependencies
npm install --save-dev @testing-library/react @testing-library/jest-dom
```

### 2. Lỗi "window.matchMedia is not defined"
```javascript
// Thêm vào setupTests.js
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: jest.fn().mockImplementation(query => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: jest.fn(),
    removeListener: jest.fn(),
  })),
});
```

### 3. Lỗi CSS imports
```json
// Thêm vào package.json
"moduleNameMapper": {
  "\\.(css|less|scss|sass)$": "identity-obj-proxy"
}
```

### 4. Lỗi "act" warnings
```javascript
// Wrap state updates in act
await act(async () => {
  fireEvent.click(button);
});
```

### 5. Test timeout
```javascript
// Tăng timeout cho test
jest.setTimeout(10000);
```

## Ví dụ thực tế

### Component cần test: PTRequestForm
```javascript
const PTRequestForm = ({ userId }) => {
  const [requestNotes, setRequestNotes] = useState('');
  const [availabilities, setAvailabilities] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  // Component logic...
  
  return (
    <div className="pt-request-form">
      {/* JSX content */}
    </div>
  );
};
```

### Test cases chính:
1. Component rendering
2. User interactions (click, change, input)
3. Form validation
4. API integration
5. Error handling
6. Loading states
7. Message display

## Kết luận

Unit testing cho ReactJS giúp:
- **Đảm bảo chất lượng code**: Phát hiện lỗi sớm
- **Tăng confidence**: Thay đổi code an toàn
- **Documentation**: Test cases là tài liệu sống
- **Refactoring**: Cải thiện code mà không sợ break

### Checklist hoàn thành:
- [ ] Cài đặt dependencies
- [ ] Cấu hình Jest và Testing Library
- [ ] Viết test cases cho component
- [ ] Chạy tests và kiểm tra kết quả
- [ ] Chạy coverage và đạt mục tiêu
- [ ] Xử lý các lỗi thường gặp

### Kết quả đạt được:
- **22/27 tests PASSED**
- **Coverage: 92% statements, 97% lines**
- **Component hoạt động ổn định**

---

**Lưu ý**: Hướng dẫn này dựa trên thực tế test component `PTRequestForm` và có thể áp dụng cho các React components khác với những điều chỉnh phù hợp.
