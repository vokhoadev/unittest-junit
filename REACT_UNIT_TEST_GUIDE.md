# Hướng Dẫn Viết Unit Test cho ReactJS

## Mục Lục
1. [Giới thiệu](#giới-thiệu)
2. [Cài đặt và Cấu hình](#cài-đặt-và-cấu-hình)
3. [Cấu trúc Test File](#cấu-trúc-test-file)
4. [Các Khái niệm Cơ bản](#các-khái-niệm-cơ-bản)
5. [Testing Components](#testing-components)
6. [Testing Hooks](#testing-hooks)
7. [Testing API Calls](#testing-api-calls)
8. [Testing User Interactions](#testing-user-interactions)
9. [Mock và Stub](#mock-và-stub)
10. [Best Practices](#best-practices)
11. [Ví dụ Thực tế](#ví-dụ-thực-tế)
12. [Troubleshooting](#troubleshooting)

## Giới thiệu

Unit testing là quá trình kiểm tra từng đơn vị nhỏ nhất của ứng dụng (thường là function hoặc component) để đảm bảo chúng hoạt động đúng như mong đợi. Trong ReactJS, unit test giúp:

- Đảm bảo components render đúng
- Kiểm tra logic xử lý sự kiện
- Xác minh state changes
- Test API integrations
- Đảm bảo code quality và reliability

## Cài đặt và Cấu hình

### 1. Dependencies cần thiết

```json
{
  "devDependencies": {
    "@testing-library/react": "^13.4.0",
    "@testing-library/jest-dom": "^5.16.5",
    "@testing-library/user-event": "^14.4.3",
    "jest": "^29.7.0",
    "jest-environment-jsdom": "^29.7.0",
    "babel-jest": "^29.7.0",
    "@babel/preset-env": "^7.23.0",
    "@babel/preset-react": "^7.22.0"
  }
}
```

### 2. Cấu hình Jest (package.json)

```json
{
  "jest": {
    "testEnvironment": "jsdom",
    "setupFilesAfterEnv": ["<rootDir>/src/setupTests.js"],
    "moduleNameMapping": {
      "^@/(.*)$": "<rootDir>/src/$1"
    },
    "collectCoverageFrom": [
      "src/**/*.{js,jsx}",
      "!src/index.js",
      "!src/setupTests.js",
      "!src/reportWebVitals.js"
    ],
    "coverageReporters": ["text", "lcov", "html"],
    "coverageDirectory": "coverage"
  }
}
```

### 3. Setup file (src/setupTests.js)

```javascript
// jest-dom adds custom jest matchers for asserting on DOM nodes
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

// Mock IntersectionObserver
global.IntersectionObserver = class IntersectionObserver {
  constructor() {}
  disconnect() {}
  observe() {}
  unobserve() {}
};

// Mock ResizeObserver
global.ResizeObserver = class ResizeObserver {
  constructor() {}
  disconnect() {}
  observe() {}
  unobserve() {}
};
```

## Cấu trúc Test File

### Quy tắc đặt tên
- Test files nên có đuôi `.test.js` hoặc `.test.jsx`
- Đặt trong thư mục `__tests__` hoặc cùng thư mục với component
- Ví dụ: `PTRequestForm.test.js`

### Cấu trúc cơ bản

```javascript
import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import '@testing-library/jest-dom';
import ComponentName from '../ComponentName';

// Mock dependencies
jest.mock('../path/to/dependency');

describe('ComponentName', () => {
  beforeEach(() => {
    // Setup before each test
  });

  afterEach(() => {
    // Cleanup after each test
  });

  describe('Feature Group 1', () => {
    it('should do something specific', () => {
      // Test implementation
    });
  });
});
```

## Các Khái niệm Cơ bản

### 1. Testing Library Queries

```javascript
// getBy* - tìm element (throw error nếu không tìm thấy)
screen.getByText('Hello World');
screen.getByRole('button');
screen.getByLabelText('Username');
screen.getByTestId('submit-button');

// queryBy* - tìm element (return null nếu không tìm thấy)
screen.queryByText('Hello World');

// findBy* - tìm element async (return promise)
await screen.findByText('Loading...');

// getAllBy* - tìm multiple elements
screen.getAllByRole('button');
```

### 2. User Events

```javascript
import userEvent from '@testing-library/user-event';

// Click events
fireEvent.click(button);
userEvent.click(button);

// Input events
fireEvent.change(input, { target: { value: 'new value' } });
userEvent.type(input, 'new value');

// Form submission
fireEvent.submit(form);
```

### 3. Async Testing

```javascript
// waitFor - chờ element xuất hiện
await waitFor(() => {
  expect(screen.getByText('Success!')).toBeInTheDocument();
});

// act - wrap state updates
await act(async () => {
  fireEvent.click(button);
});
```

## Testing Components

### 1. Component Rendering

```javascript
describe('Component Rendering', () => {
  it('should render component with correct content', () => {
    render(<ComponentName prop1="value1" />);
    
    expect(screen.getByText('Expected Text')).toBeInTheDocument();
    expect(screen.getByRole('button')).toBeInTheDocument();
  });

  it('should render different content based on props', () => {
    render(<ComponentName isVisible={true} />);
    expect(screen.getByText('Visible Content')).toBeInTheDocument();
    
    render(<ComponentName isVisible={false} />);
    expect(screen.queryByText('Visible Content')).not.toBeInTheDocument();
  });
});
```

### 2. Conditional Rendering

```javascript
it('should show loading state', () => {
  render(<ComponentName loading={true} />);
  expect(screen.getByText('Loading...')).toBeInTheDocument();
});

it('should show content when not loading', () => {
  render(<ComponentName loading={false} data={mockData} />);
  expect(screen.getByText('Content')).toBeInTheDocument();
});
```

### 3. Props Testing

```javascript
it('should handle different prop values', () => {
  const { rerender } = render(<ComponentName status="pending" />);
  expect(screen.getByText('Đang chờ')).toBeInTheDocument();
  
  rerender(<ComponentName status="completed" />);
  expect(screen.getByText('Hoàn thành')).toBeInTheDocument();
});
```

## Testing Hooks

### 1. useState Testing

```javascript
it('should update state when user interacts', () => {
  render(<ComponentWithState />);
  
  const input = screen.getByLabelText('Username');
  fireEvent.change(input, { target: { value: 'newuser' } });
  
  expect(input.value).toBe('newuser');
});
```

### 2. useEffect Testing

```javascript
it('should call API on mount', async () => {
  const mockApiCall = jest.fn().mockResolvedValue({ data: [] });
  
  render(<ComponentWithEffect apiCall={mockApiCall} />);
  
  await waitFor(() => {
    expect(mockApiCall).toHaveBeenCalled();
  });
});
```

## Testing API Calls

### 1. Mock API Module

```javascript
// Mock the API module
jest.mock('../configs/Apis', () => ({
  get: jest.fn(),
  post: jest.fn(),
  put: jest.fn(),
  delete: jest.fn(),
}));

import Apis from '../configs/Apis';
```

### 2. Test API Success

```javascript
it('should handle successful API call', async () => {
  const mockData = { id: 1, name: 'Test' };
  Apis.get.mockResolvedValue({ data: mockData });
  
  render(<ComponentWithAPI />);
  
  await waitFor(() => {
    expect(screen.getByText('Test')).toBeInTheDocument();
  });
  
  expect(Apis.get).toHaveBeenCalledWith('/api/endpoint');
});
```

### 3. Test API Error

```javascript
it('should handle API error', async () => {
  Apis.get.mockRejectedValue(new Error('Network error'));
  
  render(<ComponentWithAPI />);
  
  await waitFor(() => {
    expect(screen.getByText('Error: Network error')).toBeInTheDocument();
  });
});
```

## Testing User Interactions

### 1. Form Interactions

```javascript
describe('Form Interactions', () => {
  it('should update form fields', () => {
    render(<FormComponent />);
    
    const nameInput = screen.getByLabelText('Name');
    const emailInput = screen.getByLabelText('Email');
    
    fireEvent.change(nameInput, { target: { value: 'John Doe' } });
    fireEvent.change(emailInput, { target: { value: 'john@example.com' } });
    
    expect(nameInput.value).toBe('John Doe');
    expect(emailInput.value).toBe('john@example.com');
  });

  it('should submit form with correct data', async () => {
    const mockSubmit = jest.fn();
    render(<FormComponent onSubmit={mockSubmit} />);
    
    fireEvent.change(screen.getByLabelText('Name'), { 
      target: { value: 'John Doe' } 
    });
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
    
    expect(mockSubmit).toHaveBeenCalledWith({
      name: 'John Doe'
    });
  });
});
```

### 2. Button Interactions

```javascript
it('should call function when button is clicked', () => {
  const mockClick = jest.fn();
  render(<ButtonComponent onClick={mockClick} />);
  
  fireEvent.click(screen.getByRole('button'));
  
  expect(mockClick).toHaveBeenCalledTimes(1);
});
```

### 3. List Interactions

```javascript
it('should add item to list', () => {
  render(<ListComponent />);
  
  const addButton = screen.getByText('Add Item');
  fireEvent.click(addButton);
  
  expect(screen.getByText('New Item')).toBeInTheDocument();
});

it('should remove item from list', () => {
  render(<ListComponent items={['Item 1', 'Item 2']} />);
  
  const deleteButton = screen.getAllByText('Delete')[0];
  fireEvent.click(deleteButton);
  
  expect(screen.queryByText('Item 1')).not.toBeInTheDocument();
});
```

## Mock và Stub

### 1. Mock Functions

```javascript
// Mock function
const mockFunction = jest.fn();

// Mock with return value
const mockFunction = jest.fn().mockReturnValue('mocked value');

// Mock with implementation
const mockFunction = jest.fn().mockImplementation((arg) => {
  return arg * 2;
});

// Mock async function
const mockAsyncFunction = jest.fn().mockResolvedValue({ data: 'success' });
```

### 2. Mock Modules

```javascript
// Mock entire module
jest.mock('../utils/helper', () => ({
  formatDate: jest.fn().mockReturnValue('2023-01-01'),
  validateEmail: jest.fn().mockReturnValue(true),
}));

// Mock with implementation
jest.mock('../api/service', () => ({
  fetchData: jest.fn().mockImplementation(() => 
    Promise.resolve({ data: [] })
  ),
}));
```

### 3. Mock External Libraries

```javascript
// Mock axios
jest.mock('axios');
import axios from 'axios';

// Mock localStorage
const localStorageMock = {
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn(),
};
global.localStorage = localStorageMock;
```

## Best Practices

### 1. Test Structure (AAA Pattern)

```javascript
it('should do something specific', () => {
  // Arrange - setup test data and mocks
  const mockData = { id: 1, name: 'Test' };
  const mockFunction = jest.fn();
  
  // Act - perform the action being tested
  render(<Component data={mockData} onClick={mockFunction} />);
  fireEvent.click(screen.getByRole('button'));
  
  // Assert - verify the expected outcome
  expect(mockFunction).toHaveBeenCalledWith(mockData);
});
```

### 2. Descriptive Test Names

```javascript
// Good
it('should display error message when API call fails', () => {});

// Bad
it('should work', () => {});
```

### 3. One Concept Per Test

```javascript
// Good - separate tests
it('should render loading state', () => {});
it('should render error state', () => {});
it('should render success state', () => {});

// Bad - multiple concepts in one test
it('should render different states', () => {});
```

### 4. Cleanup

```javascript
describe('Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    cleanup(); // if needed
  });
});
```

### 5. Test Data Management

```javascript
// Create test data factories
const createMockUser = (overrides = {}) => ({
  id: 1,
  name: 'John Doe',
  email: 'john@example.com',
  ...overrides,
});

// Use in tests
const mockUser = createMockUser({ name: 'Jane Doe' });
```

## Ví dụ Thực tế

Dựa trên component `PTRequestForm` trong dự án:

### 1. Test Component Rendering

```javascript
describe('PTRequestForm Component', () => {
  it('should render PT request form when no existing request', async () => {
    Apis.get
      .mockResolvedValueOnce({ data: [] }) // No existing PT request
      .mockResolvedValueOnce({ data: [] }); // No availabilities

    render(<PTRequestForm userId="user123" />);

    await waitFor(() => {
      expect(screen.getByText('Yêu cầu Personal Trainer')).toBeInTheDocument();
      expect(screen.getByText('Chọn thời gian rảnh trong tuần để admin có thể phân công PT phù hợp')).toBeInTheDocument();
    });
  });
});
```

### 2. Test User Interactions

```javascript
it('should add new availability when clicking add button', async () => {
  Apis.get
    .mockResolvedValueOnce({ data: [] })
    .mockResolvedValueOnce({ data: [] });

  render(<PTRequestForm userId="user123" />);
  
  await waitFor(() => {
    expect(screen.getByText('Yêu cầu Personal Trainer')).toBeInTheDocument();
  });

  const addButton = screen.getByText('Thêm thời gian đầu tiên');
  
  await act(async () => {
    fireEvent.click(addButton);
  });

  expect(screen.getByDisplayValue('Thứ 2')).toBeInTheDocument();
  expect(screen.getByDisplayValue('18:00')).toBeInTheDocument();
});
```

### 3. Test Form Validation

```javascript
it('should disable submit button when no request notes', async () => {
  Apis.get
    .mockResolvedValueOnce({ data: [] })
    .mockResolvedValueOnce({ data: [] });

  render(<PTRequestForm userId="user123" />);
  
  await waitFor(() => {
    expect(screen.getByText('Yêu cầu Personal Trainer')).toBeInTheDocument();
  });

  const submitButton = screen.getByText('Gửi yêu cầu PT');
  expect(submitButton).toBeDisabled();
});
```

### 4. Test API Integration

```javascript
it('should submit PT request successfully', async () => {
  const mockResponse = {
    data: {
      id: 1,
      status: 'PENDING',
      requestNotes: 'Test notes'
    }
  };
  Apis.post.mockResolvedValue(mockResponse);

  render(<PTRequestForm userId="user123" />);

  await waitFor(() => {
    expect(screen.getByText('Yêu cầu Personal Trainer')).toBeInTheDocument();
  });

  // Add notes and availability
  const textarea = screen.getByLabelText('Ghi chú yêu cầu:');
  fireEvent.change(textarea, { target: { value: 'Test notes' } });

  const addButton = screen.getByText('Thêm thời gian đầu tiên');
  fireEvent.click(addButton);

  // Submit request
  const submitButton = screen.getByText('Gửi yêu cầu PT');
  fireEvent.click(submitButton);

  await waitFor(() => {
    expect(Apis.post).toHaveBeenCalledWith('/api/pt-request', {
      userId: 'user123',
      requestNotes: 'Test notes'
    });
    expect(screen.getByText('Đã gửi yêu cầu PT thành công!')).toBeInTheDocument();
  });
});
```

## Troubleshooting

### 1. Common Issues

**Issue: "Warning: ReactDOM.render is no longer supported"**
```javascript
// Add to setupTests.js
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
```

**Issue: "act() warning"**
```javascript
// Wrap state updates in act()
await act(async () => {
  fireEvent.click(button);
});
```

**Issue: "Element not found"**
```javascript
// Use waitFor for async elements
await waitFor(() => {
  expect(screen.getByText('Loading...')).toBeInTheDocument();
});
```

### 2. Debugging Tips

```javascript
// Print DOM structure
screen.debug();

// Print specific element
screen.debug(screen.getByRole('button'));

// Use getByTestId for reliable element selection
<div data-testid="submit-button">Submit</div>
screen.getByTestId('submit-button');
```

### 3. Performance Tips

```javascript
// Use userEvent instead of fireEvent for more realistic interactions
import userEvent from '@testing-library/user-event';

// Instead of
fireEvent.change(input, { target: { value: 'text' } });

// Use
await userEvent.type(input, 'text');
```

## Kết luận

Unit testing trong ReactJS là một kỹ năng quan trọng giúp đảm bảo chất lượng code và giảm thiểu bugs. Bằng cách tuân theo các best practices và sử dụng đúng tools, bạn có thể viết tests hiệu quả và dễ maintain.

### Checklist cho Unit Test tốt:
- [ ] Test covers all major functionality
- [ ] Tests are independent and isolated
- [ ] Clear and descriptive test names
- [ ] Proper setup and cleanup
- [ ] Mock external dependencies
- [ ] Test both success and error cases
- [ ] Use appropriate assertions
- [ ] Maintain good test coverage

### Commands hữu ích:
```bash
# Chạy tất cả tests
npm test

# Chạy tests với watch mode
npm run test:watch

# Chạy tests với coverage
npm run test:coverage

# Chạy specific test file
npm test PTRequestForm.test.js
```

Hãy bắt đầu với việc test các components đơn giản trước, sau đó dần dần test các components phức tạp hơn với nhiều interactions và API calls.
