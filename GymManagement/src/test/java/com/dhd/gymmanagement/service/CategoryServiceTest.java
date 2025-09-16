package com.dhd.gymmanagement.service;

import com.dhd.gymmanagement.entity.Category;
import com.dhd.gymmanagement.repository.CategoryRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Arrays;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

/**
 * Unit test cho CategoryService
 * Sử dụng JUnit 5 và Mockito để test các method của CategoryService
 */
@ExtendWith(MockitoExtension.class)
class CategoryServiceTest {

    @Mock
    private CategoryRepository categoryRepository;

    @InjectMocks
    private CategoryService categoryService;

    private Category testCategory;
    private List<Category> testCategories;

    @BeforeEach
    void setUp() {
        // Tạo dữ liệu test
        testCategory = new Category();
        testCategory.setId(1);
        testCategory.setName("Cardio");
        testCategory.setDescription("Cardio exercises for heart health");

        Category category2 = new Category();
        category2.setId(2);
        category2.setName("Strength");
        category2.setDescription("Strength training exercises");

        testCategories = Arrays.asList(testCategory, category2);
    }

    /**
     * Test method getAllCategories() - trường hợp thành công
     * Kiểm tra xem service có trả về đúng danh sách categories không
     */
    @Test
    void getAllCategories_ShouldReturnAllCategories() {
        // Arrange (Chuẩn bị dữ liệu)
        when(categoryRepository.findAll()).thenReturn(testCategories);

        // Act (Thực hiện hành động)
        List<Category> result = categoryService.getAllCategories();

        // Assert (Kiểm tra kết quả)
        assertNotNull(result);
        assertEquals(2, result.size());
        assertEquals("Cardio", result.get(0).getName());
        assertEquals("Strength", result.get(1).getName());

        // Verify (Xác minh repository được gọi)
        verify(categoryRepository, times(1)).findAll();
    }

    /**
     * Test method getAllCategories() - trường hợp danh sách rỗng
     */
    @Test
    void getAllCategories_WhenNoCategories_ShouldReturnEmptyList() {
        // Arrange
        when(categoryRepository.findAll()).thenReturn(Arrays.asList());

        // Act
        List<Category> result = categoryService.getAllCategories();

        // Assert
        assertNotNull(result);
        assertTrue(result.isEmpty());
        verify(categoryRepository, times(1)).findAll();
    }

    /**
     * Test method getCategoryById() - trường hợp tìm thấy category
     */
    @Test
    void getCategoryById_WhenCategoryExists_ShouldReturnCategory() {
        // Arrange
        Integer categoryId = 1;
        when(categoryRepository.findById(categoryId)).thenReturn(Optional.of(testCategory));

        // Act
        Category result = categoryService.getCategoryById(categoryId);

        // Assert
        assertNotNull(result);
        assertEquals(testCategory.getId(), result.getId());
        assertEquals(testCategory.getName(), result.getName());
        assertEquals(testCategory.getDescription(), result.getDescription());

        // Verify
        verify(categoryRepository, times(1)).findById(categoryId);
    }

    /**
     * Test method getCategoryById() - trường hợp không tìm thấy category
     */
    @Test
    void getCategoryById_WhenCategoryNotExists_ShouldReturnNull() {
        // Arrange
        Integer categoryId = 999;
        when(categoryRepository.findById(categoryId)).thenReturn(Optional.empty());

        // Act
        Category result = categoryService.getCategoryById(categoryId);

        // Assert
        assertNull(result);

        // Verify
        verify(categoryRepository, times(1)).findById(categoryId);
    }

    /**
     * Test method createCategory() - trường hợp thành công
     */
    @Test
    void createCategory_ShouldReturnSavedCategory() {
        // Arrange
        Category newCategory = new Category();
        newCategory.setName("Yoga");
        newCategory.setDescription("Yoga exercises for flexibility");

        Category savedCategory = new Category();
        savedCategory.setId(3);
        savedCategory.setName("Yoga");
        savedCategory.setDescription("Yoga exercises for flexibility");

        when(categoryRepository.save(any(Category.class))).thenReturn(savedCategory);

        // Act
        Category result = categoryService.createCategory(newCategory);

        // Assert
        assertNotNull(result);
        assertEquals(savedCategory.getId(), result.getId());
        assertEquals(savedCategory.getName(), result.getName());
        assertEquals(savedCategory.getDescription(), result.getDescription());

        // Verify
        verify(categoryRepository, times(1)).save(newCategory);
    }

    /**
     * Test method createCategory() - với category null
     */
    @Test
    void createCategory_WithNullCategory_ShouldHandleGracefully() {
        // Arrange
        when(categoryRepository.save(null)).thenThrow(new IllegalArgumentException());

        // Act & Assert
        assertThrows(IllegalArgumentException.class, () -> {
            categoryService.createCategory(null);
        });

        // Verify
        verify(categoryRepository, times(1)).save(null);
    }

    /**
     * Test method updateCategory() - trường hợp thành công
     */
    @Test
    void updateCategory_ShouldReturnUpdatedCategory() {
        // Arrange
        Category updatedCategory = new Category();
        updatedCategory.setId(1);
        updatedCategory.setName("Cardio Updated");
        updatedCategory.setDescription("Updated cardio exercises for heart health");

        when(categoryRepository.save(any(Category.class))).thenReturn(updatedCategory);

        // Act
        Category result = categoryService.updateCategory(updatedCategory);

        // Assert
        assertNotNull(result);
        assertEquals(updatedCategory.getId(), result.getId());
        assertEquals(updatedCategory.getName(), result.getName());
        assertEquals(updatedCategory.getDescription(), result.getDescription());

        // Verify
        verify(categoryRepository, times(1)).save(updatedCategory);
    }

    /**
     * Test method updateCategory() - với category có ID null (tạo mới)
     */
    @Test
    void updateCategory_WithNullId_ShouldCreateNewCategory() {
        // Arrange
        Category newCategory = new Category();
        newCategory.setId(null);
        newCategory.setName("New Category");
        newCategory.setDescription("New category description");

        Category savedCategory = new Category();
        savedCategory.setId(4);
        savedCategory.setName("New Category");
        savedCategory.setDescription("New category description");

        when(categoryRepository.save(any(Category.class))).thenReturn(savedCategory);

        // Act
        Category result = categoryService.updateCategory(newCategory);

        // Assert
        assertNotNull(result);
        assertEquals(savedCategory.getId(), result.getId());
        assertEquals(savedCategory.getName(), result.getName());
        assertEquals(savedCategory.getDescription(), result.getDescription());

        // Verify
        verify(categoryRepository, times(1)).save(newCategory);
    }

    /**
     * Test method deleteCategory() - trường hợp thành công
     */
    @Test
    void deleteCategory_ShouldCallRepositoryDelete() {
        // Arrange
        Integer categoryId = 1;
        doNothing().when(categoryRepository).deleteById(categoryId);

        // Act
        categoryService.deleteCategory(categoryId);

        // Assert & Verify
        verify(categoryRepository, times(1)).deleteById(categoryId);
    }

    /**
     * Test method deleteCategory() - với ID null
     */
    @Test
    void deleteCategory_WithNullId_ShouldThrowException() {
        // Arrange
        doThrow(new IllegalArgumentException("ID cannot be null")).when(categoryRepository).deleteById(null);

        // Act & Assert
        assertThrows(IllegalArgumentException.class, () -> {
            categoryService.deleteCategory(null);
        });

        // Verify
        verify(categoryRepository, times(1)).deleteById(null);
    }

    /**
     * Test method deleteCategory() - với ID không tồn tại
     */
    @Test
    void deleteCategory_WithNonExistentId_ShouldNotThrowException() {
        // Arrange
        Integer nonExistentId = 999;
        doNothing().when(categoryRepository).deleteById(nonExistentId);

        // Act & Assert - không ném exception
        assertDoesNotThrow(() -> {
            categoryService.deleteCategory(nonExistentId);
        });

        // Verify
        verify(categoryRepository, times(1)).deleteById(nonExistentId);
    }
}
