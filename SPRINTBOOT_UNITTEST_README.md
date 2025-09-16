# Hướng dẫn viết Unit Test cho Spring Boot Service

## Mục lục
1. [Giới thiệu](#giới-thiệu)
2. [Chuẩn bị môi trường](#chuẩn-bị-môi-trường)
3. [Cấu trúc project](#cấu-trúc-project)
4. [Viết Unit Test từng bước](#viết-unit-test-từng-bước)
5. [Cấu hình JaCoCo Coverage](#cấu-hình-jacoco-coverage)
6. [Chạy test và tạo báo cáo](#chạy-test-và-tạo-báo-cáo)
7. [Best Practices](#best-practices)
8. [Troubleshooting](#troubleshooting)

## Giới thiệu

Tài liệu này hướng dẫn chi tiết cách viết unit test cho Spring Boot service sử dụng:
- **JUnit 5** - Framework testing chính
- **Mockito** - Framework mocking
- **JaCoCo** - Tool đo code coverage
- **Maven** - Build tool

## Chuẩn bị môi trường

### Yêu cầu hệ thống
- Java 17+
- Maven 3.6+
- IDE (IntelliJ IDEA, Eclipse, VS Code)

### Dependencies cần thiết
```xml
<dependencies>
    <!-- Spring Boot Test Starter -->
    <dependency>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-test</artifactId>
        <scope>test</scope>
    </dependency>
    
    <!-- H2 Database cho test -->
    <dependency>
        <groupId>com.h2database</groupId>
        <artifactId>h2</artifactId>
        <scope>test</scope>
    </dependency>
</dependencies>
```

## Cấu trúc project

```
src/
├── main/
│   └── java/
│       └── com/dhd/gymmanagement/
│           ├── entity/
│           ├── repository/
│           └── service/
└── test/
    └── java/
        └── com/dhd/gymmanagement/
            └── service/
                └── CategoryServiceTest.java
```

## Viết Unit Test từng bước

### Bước 1: Tạo file test class

Tạo file `CategoryServiceTest.java` trong thư mục `src/test/java/com/dhd/gymmanagement/service/`

```java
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
}
```

### Bước 2: Viết test cho method getAllCategories()

```java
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
```

### Bước 3: Viết test cho method getCategoryById()

```java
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
```

### Bước 4: Viết test cho method createCategory()

```java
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
```

### Bước 5: Viết test cho method updateCategory()

```java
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
```

### Bước 6: Viết test cho method deleteCategory()

```java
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
```

## Cấu hình JaCoCo Coverage

### Bước 1: Thêm JaCoCo plugin vào pom.xml

```xml
<plugin>
    <groupId>org.jacoco</groupId>
    <artifactId>jacoco-maven-plugin</artifactId>
    <version>0.8.12</version>
    <executions>
        <execution>
            <goals>
                <goal>prepare-agent</goal>
            </goals>
        </execution>
        <execution>
            <id>report</id>
            <phase>test</phase>
            <goals>
                <goal>report</goal>
            </goals>
        </execution>
    </executions>
</plugin>
```

### Bước 2: Cấu hình test properties

Tạo file `src/test/resources/application-test.properties`:

```properties
spring.datasource.url=jdbc:h2:mem:testdb;DB_CLOSE_DELAY=-1
spring.datasource.driver-class-name=org.h2.Driver
spring.datasource.username=sa
spring.datasource.password=

spring.jpa.hibernate.ddl-auto=create-drop
spring.jpa.show-sql=true
spring.jpa.database-platform=org.hibernate.dialect.H2Dialect

spring.mail.host=localhost
spring.mail.port=25
```

## Chạy test và tạo báo cáo

### Chạy test đơn lẻ
```bash
# Chạy test cho CategoryServiceTest
mvn test -Dtest=CategoryServiceTest

# Chạy tất cả test
mvn test
```

### Tạo báo cáo coverage
```bash
# Chạy test và tạo báo cáo coverage
mvn test -Dtest=CategoryServiceTest jacoco:report

# Hoặc clean và chạy lại
mvn clean test -Dtest=CategoryServiceTest jacoco:report
```

### Xem báo cáo coverage
```bash
# Mở báo cáo trong browser
open target/site/jacoco/index.html

# Hoặc trên Windows
start target/site/jacoco/index.html
```

## Kết quả Coverage

Sau khi chạy test, bạn sẽ có báo cáo coverage với:

- **Instructions**: 32/32 (100%)
- **Branches**: 0/0 (n/a)
- **Lines**: 7/7 (100%)
- **Methods**: 6/6 (100%)
- **Classes**: 1/1 (100%)

## Best Practices

### 1. Naming Convention
- Tên test method: `methodName_WhenCondition_ShouldExpectedResult`
- Ví dụ: `getCategoryById_WhenCategoryExists_ShouldReturnCategory`

### 2. Test Structure (AAA Pattern)
```java
@Test
void testMethod() {
    // Arrange - Chuẩn bị dữ liệu
    when(mock.method()).thenReturn(expectedValue);
    
    // Act - Thực hiện hành động
    Result result = service.method();
    
    // Assert - Kiểm tra kết quả
    assertNotNull(result);
    assertEquals(expected, result);
    
    // Verify - Xác minh mock được gọi
    verify(mock, times(1)).method();
}
```

### 3. Test Data Setup
- Sử dụng `@BeforeEach` để setup dữ liệu test
- Tạo dữ liệu test rõ ràng và dễ hiểu
- Sử dụng builder pattern cho object phức tạp

### 4. Mocking Best Practices
- Mock external dependencies (Repository, Service)
- Verify interactions với mock objects
- Sử dụng `@Mock` và `@InjectMocks` annotations

### 5. Assertions
- Sử dụng specific assertions (`assertEquals`, `assertNotNull`)
- Test cả trường hợp thành công và lỗi
- Verify behavior, không chỉ kết quả

## Troubleshooting

### Lỗi thường gặp

#### 1. Database Configuration Error
```
Driver com.mysql.cj.jdbc.Driver claims to not accept jdbcUrl
```
**Giải pháp**: Cấu hình đúng driver trong `application-test.properties`

#### 2. JaCoCo Version Compatibility
```
Unsupported class file major version 67
```
**Giải pháp**: Sử dụng JaCoCo version 0.8.12+ cho Java 17

#### 3. Missing Environment Variables
```
Could not resolve placeholder 'SENDGRID_API_KEY'
```
**Giải pháp**: Cấu hình default values trong test properties

#### 4. Mockito Agent Warning
```
Mockito is currently self-attaching to enable the inline-mock-maker
```
**Giải pháp**: Thêm Mockito agent vào Maven Surefire plugin

```xml
<plugin>
    <groupId>org.apache.maven.plugins</groupId>
    <artifactId>maven-surefire-plugin</artifactId>
    <configuration>
        <argLine>-javaagent:${settings.localRepository}/net/bytebuddy/byte-buddy-agent/1.17.6/byte-buddy-agent-1.17.6.jar</argLine>
    </configuration>
</plugin>
```

## Tài liệu tham khảo

- [JUnit 5 User Guide](https://junit.org/junit5/docs/current/user-guide/)
- [Mockito Documentation](https://javadoc.io/doc/org.mockito/mockito-core/latest/org.mockito/Mockito.html)
- [JaCoCo Documentation](https://www.jacoco.org/jacoco/trunk/doc/)
- [Spring Boot Testing](https://spring.io/guides/gs/testing-web/)

## Hỗ trợ

Nếu gặp vấn đề trong quá trình viết unit test, hãy:

1. Kiểm tra log lỗi chi tiết
2. Xem lại cấu hình dependencies
3. Đảm bảo test data setup đúng
4. Verify mock behavior

---

**Tác giả**: Development Team  
**Ngày cập nhật**: 16/09/2025  
**Phiên bản**: 1.0
