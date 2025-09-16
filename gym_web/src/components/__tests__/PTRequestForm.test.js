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
    // Mock console.error to avoid noise in test output
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('Component Rendering', () => {
    it('should render PT request form when no existing request', async () => {
      // Mock API responses
      Apis.get
        .mockResolvedValueOnce({ data: [] }) // No existing PT request
        .mockResolvedValueOnce({ data: [] }); // No availabilities

      render(<PTRequestForm userId={mockUserId} />);

      await waitFor(() => {
        expect(screen.getByText('Yêu cầu Personal Trainer')).toBeInTheDocument();
        expect(screen.getByText('Chọn thời gian rảnh trong tuần để admin có thể phân công PT phù hợp')).toBeInTheDocument();
        expect(screen.getByLabelText('Ghi chú yêu cầu:')).toBeInTheDocument();
        expect(screen.getByText('Thời gian rảnh trong tuần')).toBeInTheDocument();
      });
    });

    it('should render status card when PT request exists', async () => {
      const mockPTRequest = {
        id: 1,
        status: 'PENDING',
        requestNotes: 'Test request notes',
        createdAt: '2023-01-01T00:00:00Z',
        trainer: {
          user: {
            name: 'John Doe'
          },
          specialization: 'Weight Training'
        }
      };

      Apis.get
        .mockResolvedValueOnce({ data: [mockPTRequest] })
        .mockResolvedValueOnce({ data: [] });

      render(<PTRequestForm userId={mockUserId} />);

      await waitFor(() => {
        expect(screen.getByText('Trạng thái yêu cầu PT')).toBeInTheDocument();
        expect(screen.getByText('Đang chờ phân công')).toBeInTheDocument();
        expect(screen.getByText('Test request notes')).toBeInTheDocument();
        expect(screen.getByText('PT được phân công:')).toBeInTheDocument();
        expect(screen.getByText('John Doe')).toBeInTheDocument();
      });
    });

    it('should render empty state when no availabilities', async () => {
      Apis.get
        .mockResolvedValueOnce({ data: [] })
        .mockResolvedValueOnce({ data: [] });

      render(<PTRequestForm userId={mockUserId} />);

      await waitFor(() => {
        expect(screen.getByText('Chưa có thời gian rảnh nào. Hãy thêm thời gian rảnh của bạn!')).toBeInTheDocument();
        expect(screen.getByText('Thêm thời gian đầu tiên')).toBeInTheDocument();
      });
    });
  });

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
      expect(screen.getByDisplayValue('19:00')).toBeInTheDocument();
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

    it('should update availability when changing start time', async () => {
      const addButton = screen.getByText('Thêm thời gian đầu tiên');

      await act(async () => {
        fireEvent.click(addButton);
      });

      const startTimeSelect = screen.getAllByDisplayValue('18:00')[0];

      await act(async () => {
        fireEvent.change(startTimeSelect, { target: { value: '19:00' } });
      });

      expect(screen.getByDisplayValue('19:00')).toBeInTheDocument();
    });

    it('should update availability when changing end time', async () => {
      const addButton = screen.getByText('Thêm thời gian đầu tiên');

      await act(async () => {
        fireEvent.click(addButton);
      });

      const endTimeSelect = screen.getByDisplayValue('19:00');

      await act(async () => {
        fireEvent.change(endTimeSelect, { target: { value: '20:00' } });
      });

      expect(screen.getByDisplayValue('20:00')).toBeInTheDocument();
    });

    it('should remove availability when clicking delete button', async () => {
      const addButton = screen.getByText('Thêm thời gian đầu tiên');

      await act(async () => {
        fireEvent.click(addButton);
      });

      expect(screen.getByDisplayValue('Thứ 2')).toBeInTheDocument();

      const deleteButton = screen.getByTitle('Xóa thời gian này');

      await act(async () => {
        fireEvent.click(deleteButton);
      });

      expect(screen.queryByDisplayValue('Thứ 2')).not.toBeInTheDocument();
      expect(screen.getByText('Chưa có thời gian rảnh nào. Hãy thêm thời gian rảnh của bạn!')).toBeInTheDocument();
    });

    it('should add multiple availabilities', async () => {
      const addButton = screen.getByText('Thêm thời gian đầu tiên');

      await act(async () => {
        fireEvent.click(addButton);
      });

      const addMoreButton = screen.getByText('Thêm thời gian');

      await act(async () => {
        fireEvent.click(addMoreButton);
      });

      const daySelects = screen.getAllByDisplayValue('Thứ 2');
      expect(daySelects).toHaveLength(2);
    });
  });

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

    it('should disable submit button when no availabilities', async () => {
      const textarea = screen.getByLabelText('Ghi chú yêu cầu:');

      await act(async () => {
        fireEvent.change(textarea, { target: { value: 'Test notes' } });
      });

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

    it('should show error message when submitting without notes', async () => {
      const addButton = screen.getByText('Thêm thời gian đầu tiên');

      await act(async () => {
        fireEvent.click(addButton);
      });

      const submitButton = screen.getByText('Gửi yêu cầu PT');

      await act(async () => {
        fireEvent.click(submitButton);
      });

      expect(screen.getByText('Vui lòng nhập ghi chú yêu cầu!')).toBeInTheDocument();
    });
  });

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

    it('should load user availabilities on mount', async () => {
      render(<PTRequestForm userId={mockUserId} />);

      await waitFor(() => {
        expect(Apis.get).toHaveBeenCalledWith(`${mockEndpoints['pt-availability']}/${mockUserId}`);
      });
    });

    it('should save availabilities successfully', async () => {
      Apis.post.mockResolvedValue({ data: { success: true } });

      render(<PTRequestForm userId={mockUserId} />);

      await waitFor(() => {
        expect(screen.getByText('Yêu cầu Personal Trainer')).toBeInTheDocument();
      });

      // Add availability
      const addButton = screen.getByText('Thêm thời gian đầu tiên');

      await act(async () => {
        fireEvent.click(addButton);
      });

      // Save availabilities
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

    it('should handle save availabilities error', async () => {
      Apis.post.mockRejectedValue(new Error('Network error'));

      render(<PTRequestForm userId={mockUserId} />);

      await waitFor(() => {
        expect(screen.getByText('Yêu cầu Personal Trainer')).toBeInTheDocument();
      });

      // Add availability
      const addButton = screen.getByText('Thêm thời gian đầu tiên');

      await act(async () => {
        fireEvent.click(addButton);
      });

      // Save availabilities
      const saveButton = screen.getByText('Lưu thời gian rảnh');

      await act(async () => {
        fireEvent.click(saveButton);
      });

      await waitFor(() => {
        expect(screen.getByText('Lỗi khi lưu thời gian rảnh: Network error')).toBeInTheDocument();
      });
    });

    it('should submit PT request successfully', async () => {
      const mockResponse = {
        data: {
          id: 1,
          status: 'PENDING',
          requestNotes: 'Test notes'
        }
      };
      Apis.post.mockResolvedValue(mockResponse);

      render(<PTRequestForm userId={mockUserId} />);

      await waitFor(() => {
        expect(screen.getByText('Yêu cầu Personal Trainer')).toBeInTheDocument();
      });

      // Add notes and availability
      const textarea = screen.getByLabelText('Ghi chú yêu cầu:');

      await act(async () => {
        fireEvent.change(textarea, { target: { value: 'Test notes' } });
      });

      const addButton = screen.getByText('Thêm thời gian đầu tiên');

      await act(async () => {
        fireEvent.click(addButton);
      });

      // Submit request
      const submitButton = screen.getByText('Gửi yêu cầu PT');

      await act(async () => {
        fireEvent.click(submitButton);
      });

      await waitFor(() => {
        expect(Apis.post).toHaveBeenCalledWith(mockEndpoints['pt-request'], {
          userId: mockUserId,
          requestNotes: 'Test notes'
        });
        expect(screen.getByText('Đã gửi yêu cầu PT thành công! Admin sẽ xem xét và phân công PT cho bạn.')).toBeInTheDocument();
      });
    });

    it('should handle PT request submission error', async () => {
      Apis.post.mockRejectedValue(new Error('Submission failed'));

      render(<PTRequestForm userId={mockUserId} />);

      await waitFor(() => {
        expect(screen.getByText('Yêu cầu Personal Trainer')).toBeInTheDocument();
      });

      // Add notes and availability
      const textarea = screen.getByLabelText('Ghi chú yêu cầu:');

      await act(async () => {
        fireEvent.change(textarea, { target: { value: 'Test notes' } });
      });

      const addButton = screen.getByText('Thêm thời gian đầu tiên');

      await act(async () => {
        fireEvent.click(addButton);
      });

      // Submit request
      const submitButton = screen.getByText('Gửi yêu cầu PT');

      await act(async () => {
        fireEvent.click(submitButton);
      });

      await waitFor(() => {
        expect(screen.getByText('Lỗi khi gửi yêu cầu PT: Submission failed')).toBeInTheDocument();
      });
    });
  });

  describe('Status Display', () => {
    it('should display correct status labels', async () => {
      const statusLabels = {
        'PENDING': 'Đang chờ phân công',
        'ASSIGNED': 'Đã được phân công',
        'ACTIVE': 'Đang hoạt động',
        'COMPLETED': 'Hoàn thành',
        'CANCELLED': 'Hủy bỏ'
      };

      for (const [status, label] of Object.entries(statusLabels)) {
        const mockPTRequest = {
          id: 1,
          status: status,
          requestNotes: 'Test notes',
          createdAt: '2023-01-01T00:00:00Z'
        };

        Apis.get
          .mockResolvedValueOnce({ data: [mockPTRequest] })
          .mockResolvedValueOnce({ data: [] });

        render(<PTRequestForm userId={mockUserId} />);

        await waitFor(() => {
          expect(screen.getByText(label)).toBeInTheDocument();
        });
      }
    });

    it('should display unknown status correctly', async () => {
      const mockPTRequest = {
        id: 1,
        status: 'UNKNOWN_STATUS',
        requestNotes: 'Test notes',
        createdAt: '2023-01-01T00:00:00Z'
      };

      Apis.get
        .mockResolvedValueOnce({ data: [mockPTRequest] })
        .mockResolvedValueOnce({ data: [] });

      render(<PTRequestForm userId={mockUserId} />);

      await waitFor(() => {
        expect(screen.getByText('UNKNOWN_STATUS')).toBeInTheDocument();
      });
    });

    it('should display trainer information when assigned', async () => {
      const mockPTRequest = {
        id: 1,
        status: 'ASSIGNED',
        requestNotes: 'Test notes',
        createdAt: '2023-01-01T00:00:00Z',
        trainer: {
          user: {
            name: 'John Doe'
          },
          specialization: 'Weight Training'
        }
      };

      Apis.get
        .mockResolvedValueOnce({ data: [mockPTRequest] })
        .mockResolvedValueOnce({ data: [] });

      render(<PTRequestForm userId={mockUserId} />);

      await waitFor(() => {
        expect(screen.getByText('PT được phân công:')).toBeInTheDocument();
        expect(screen.getByText('John Doe')).toBeInTheDocument();
        expect(screen.getByText('Weight Training')).toBeInTheDocument();
      });
    });
  });

  describe('Loading States', () => {
    it('should show loading state when saving availabilities', async () => {
      Apis.post.mockImplementation(() => new Promise(resolve => setTimeout(resolve, 100)));

      render(<PTRequestForm userId={mockUserId} />);

      await waitFor(() => {
        expect(screen.getByText('Yêu cầu Personal Trainer')).toBeInTheDocument();
      });

      // Add availability
      const addButton = screen.getByText('Thêm thời gian đầu tiên');

      await act(async () => {
        fireEvent.click(addButton);
      });

      // Save availabilities
      const saveButton = screen.getByText('Lưu thời gian rảnh');

      await act(async () => {
        fireEvent.click(saveButton);
      });

      expect(screen.getByText('Đang lưu...')).toBeInTheDocument();
    });

    it('should show loading state when submitting PT request', async () => {
      Apis.post.mockImplementation(() => new Promise(resolve => setTimeout(resolve, 100)));

      render(<PTRequestForm userId={mockUserId} />);

      await waitFor(() => {
        expect(screen.getByText('Yêu cầu Personal Trainer')).toBeInTheDocument();
      });

      // Add notes and availability
      const textarea = screen.getByLabelText('Ghi chú yêu cầu:');

      await act(async () => {
        fireEvent.change(textarea, { target: { value: 'Test notes' } });
      });

      const addButton = screen.getByText('Thêm thời gian đầu tiên');

      await act(async () => {
        fireEvent.click(addButton);
      });

      // Submit request
      const submitButton = screen.getByText('Gửi yêu cầu PT');

      await act(async () => {
        fireEvent.click(submitButton);
      });

      expect(screen.getByText('Đang gửi...')).toBeInTheDocument();
    });
  });

  describe('Message Display', () => {
    it('should show success message with correct styling', async () => {
      Apis.post.mockResolvedValue({ data: { success: true } });

      render(<PTRequestForm userId={mockUserId} />);

      await waitFor(() => {
        expect(screen.getByText('Yêu cầu Personal Trainer')).toBeInTheDocument();
      });

      // Add availability
      const addButton = screen.getByText('Thêm thời gian đầu tiên');

      await act(async () => {
        fireEvent.click(addButton);
      });

      // Save availabilities
      const saveButton = screen.getByText('Lưu thời gian rảnh');

      await act(async () => {
        fireEvent.click(saveButton);
      });

      await waitFor(() => {
        const message = screen.getByText('Đã lưu thời gian rảnh thành công!');
        expect(message).toBeInTheDocument();
        expect(message).toHaveClass('alert-success');
      });
    });

    it('should show error message with correct styling', async () => {
      Apis.post.mockRejectedValue(new Error('Network error'));

      render(<PTRequestForm userId={mockUserId} />);

      await waitFor(() => {
        expect(screen.getByText('Yêu cầu Personal Trainer')).toBeInTheDocument();
      });

      // Add availability
      const addButton = screen.getByText('Thêm thời gian đầu tiên');

      await act(async () => {
        fireEvent.click(addButton);
      });

      // Save availabilities
      const saveButton = screen.getByText('Lưu thời gian rảnh');

      await act(async () => {
        fireEvent.click(saveButton);
      });

      await waitFor(() => {
        const message = screen.getByText('Lỗi khi lưu thời gian rảnh: undefined');
        expect(message).toBeInTheDocument();
        expect(message).toHaveClass('alert-danger');
      });
    });
  });

  describe('Form Info Section', () => {
    it('should display process information', async () => {
      Apis.get
        .mockResolvedValueOnce({ data: [] })
        .mockResolvedValueOnce({ data: [] });

      render(<PTRequestForm userId={mockUserId} />);

      await waitFor(() => {
        expect(screen.getByText('Quy trình yêu cầu PT:')).toBeInTheDocument();
        expect(screen.getByText('Chọn thời gian rảnh trong tuần')).toBeInTheDocument();
        expect(screen.getByText('Nhập ghi chú yêu cầu')).toBeInTheDocument();
        expect(screen.getByText('Gửi yêu cầu')).toBeInTheDocument();
        expect(screen.getByText('Admin sẽ xem xét và phân công PT')).toBeInTheDocument();
        expect(screen.getByText('PT sẽ liên hệ để lên lịch tập cụ thể')).toBeInTheDocument();
      });
    });
  });
});
