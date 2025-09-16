# Hướng dẫn viết Unit Test JUnit cho Spring Boot

## Mục lục
1. [Tổng quan về Unit Testing trong Spring Boot](#tổng-quan-về-unit-testing-trong-spring-boot)
2. [Các loại test trong Spring Boot](#các-loại-test-trong-spring-boot)
3. [Cấu hình môi trường test](#cấu-hình-môi-trường-test)
4. [Unit Test cho Service Layer](#unit-test-cho-service-layer)
5. [Unit Test cho Controller Layer](#unit-test-cho-controller-layer)
6. [Unit Test cho Repository Layer](#unit-test-cho-repository-layer)
7. [Integration Test](#integration-test)
8. [Test Configuration và Profiles](#test-configuration-và-profiles)
9. [Mocking và Test Doubles](#mocking-và-test-doubles)
10. [Assertions và Matchers](#assertions-và-matchers)
11. [Test Data Management](#test-data-management)
12. [Code Coverage với JaCoCo](#code-coverage-với-jacoco)
13. [Best Practices và Patterns](#best-practices-và-patterns)
14. [Troubleshooting](#troubleshooting)

## Tổng quan về Unit Testing trong Spring Boot

### Unit Test là gì?
Unit test là việc test từng đơn vị nhỏ nhất của code (method, class) một cách độc lập, không phụ thuộc vào các component khác.

### Tại sao cần Unit Test?
- **Phát hiện lỗi sớm**: Tìm bug ngay trong quá trình development
- **Refactoring an toàn**: Thay đổi code mà không sợ phá vỡ chức năng
- **Documentation**: Test cases là tài liệu sống của code
- **Confidence**: Tự tin deploy code mới
- **Quality**: Đảm bảo chất lượng code

### Spring Boot Testing Stack
- **JUnit 5**: Framework testing chính
- **Mockito**: Mocking framework
- **AssertJ**: Fluent assertions
- **TestContainers**: Integration testing
- **JaCoCo**: Code coverage

## Các loại test trong Spring Boot

### 1. Unit Tests
- Test từng component riêng lẻ
- Sử dụng mocks cho dependencies
- Nhanh, độc lập, không cần Spring context

### 2. Integration Tests
- Test tương tác giữa các components
- Sử dụng Spring Test context
- Test với database thật hoặc in-memory

### 3. Web Layer Tests
- Test HTTP endpoints
- MockMvc hoặc WebTestClient
- Test request/response handling

### 4. Repository Tests
- Test data access layer
- @DataJpaTest annotation
- Test với H2 in-memory database

## Cấu hình môi trường test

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
    
    <!-- TestContainers cho integration test -->
    <dependency>
        <groupId>org.testcontainers</groupId>
        <artifactId>junit-jupiter</artifactId>
        <scope>test</scope>
    </dependency>
    
    <!-- JaCoCo cho code coverage -->
    <plugin>
        <groupId>org.jacoco</groupId>
        <artifactId>jacoco-maven-plugin</artifactId>
        <version>0.8.12</version>
    </plugin>
</dependencies>
```

### Test Configuration

```properties
# application-test.properties
spring.datasource.url=jdbc:h2:mem:testdb;DB_CLOSE_DELAY=-1
spring.datasource.driver-class-name=org.h2.Driver
spring.datasource.username=sa
spring.datasource.password=

spring.jpa.hibernate.ddl-auto=create-drop
spring.jpa.show-sql=true
spring.jpa.database-platform=org.hibernate.dialect.H2Dialect

# Disable security for testing
spring.security.user.name=test
spring.security.user.password=test

# Disable external services
spring.mail.host=localhost
spring.mail.port=25
```

## Unit Test cho Service Layer

### Ví dụ: UserService

```java
@Service
@Transactional
public class UserService {
    
    @Autowired
    private UserRepository userRepository;
    
    @Autowired
    private EmailService emailService;
    
    @Autowired
    private PasswordEncoder passwordEncoder;
    
    public User createUser(CreateUserRequest request) {
        // Validation
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new UserAlreadyExistsException("Email already exists");
        }
        
        // Create user
        User user = new User();
        user.setEmail(request.getEmail());
        user.setName(request.getName());
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setStatus(UserStatus.ACTIVE);
        
        User savedUser = userRepository.save(user);
        
        // Send welcome email
        emailService.sendWelcomeEmail(savedUser.getEmail(), savedUser.getName());
        
        return savedUser;
    }
    
    public User getUserById(Long id) {
        return userRepository.findById(id)
            .orElseThrow(() -> new UserNotFoundException("User not found"));
    }
    
    public List<User> getAllUsers() {
        return userRepository.findAll();
    }
    
    public User updateUser(Long id, UpdateUserRequest request) {
        User user = getUserById(id);
        
        if (request.getName() != null) {
            user.setName(request.getName());
        }
        if (request.getEmail() != null) {
            user.setEmail(request.getEmail());
        }
        
        return userRepository.save(user);
    }
    
    public void deleteUser(Long id) {
        User user = getUserById(id);
        userRepository.delete(user);
    }
}
```

### Unit Test cho UserService

```java
@ExtendWith(MockitoExtension.class)
class UserServiceTest {
    
    @Mock
    private UserRepository userRepository;
    
    @Mock
    private EmailService emailService;
    
    @Mock
    private PasswordEncoder passwordEncoder;
    
    @InjectMocks
    private UserService userService;
    
    private User testUser;
    private CreateUserRequest createRequest;
    private UpdateUserRequest updateRequest;
    
    @BeforeEach
    void setUp() {
        testUser = User.builder()
            .id(1L)
            .email("test@example.com")
            .name("Test User")
            .password("encodedPassword")
            .status(UserStatus.ACTIVE)
            .build();
            
        createRequest = CreateUserRequest.builder()
            .email("test@example.com")
            .name("Test User")
            .password("password123")
            .build();
            
        updateRequest = UpdateUserRequest.builder()
            .name("Updated Name")
            .email("updated@example.com")
            .build();
    }
    
    @Nested
    @DisplayName("Create User Tests")
    class CreateUserTests {
        
        @Test
        @DisplayName("Should create user successfully")
        void createUser_ShouldCreateUserSuccessfully() {
            // Arrange
            when(userRepository.existsByEmail(createRequest.getEmail())).thenReturn(false);
            when(passwordEncoder.encode(createRequest.getPassword())).thenReturn("encodedPassword");
            when(userRepository.save(any(User.class))).thenReturn(testUser);
            
            // Act
            User result = userService.createUser(createRequest);
            
            // Assert
            assertThat(result).isNotNull();
            assertThat(result.getEmail()).isEqualTo(createRequest.getEmail());
            assertThat(result.getName()).isEqualTo(createRequest.getName());
            assertThat(result.getStatus()).isEqualTo(UserStatus.ACTIVE);
            
            // Verify
            verify(userRepository).existsByEmail(createRequest.getEmail());
            verify(passwordEncoder).encode(createRequest.getPassword());
            verify(userRepository).save(any(User.class));
            verify(emailService).sendWelcomeEmail(testUser.getEmail(), testUser.getName());
        }
        
        @Test
        @DisplayName("Should throw exception when email already exists")
        void createUser_WhenEmailExists_ShouldThrowException() {
            // Arrange
            when(userRepository.existsByEmail(createRequest.getEmail())).thenReturn(true);
            
            // Act & Assert
            assertThatThrownBy(() -> userService.createUser(createRequest))
                .isInstanceOf(UserAlreadyExistsException.class)
                .hasMessage("Email already exists");
                
            verify(userRepository).existsByEmail(createRequest.getEmail());
            verify(userRepository, never()).save(any(User.class));
            verify(emailService, never()).sendWelcomeEmail(anyString(), anyString());
        }
    }
    
    @Nested
    @DisplayName("Get User Tests")
    class GetUserTests {
        
        @Test
        @DisplayName("Should return user when found")
        void getUserById_WhenUserExists_ShouldReturnUser() {
            // Arrange
            when(userRepository.findById(1L)).thenReturn(Optional.of(testUser));
            
            // Act
            User result = userService.getUserById(1L);
            
            // Assert
            assertThat(result).isNotNull();
            assertThat(result.getId()).isEqualTo(1L);
            assertThat(result.getEmail()).isEqualTo("test@example.com");
            
            // Verify
            verify(userRepository).findById(1L);
        }
        
        @Test
        @DisplayName("Should throw exception when user not found")
        void getUserById_WhenUserNotFound_ShouldThrowException() {
            // Arrange
            when(userRepository.findById(999L)).thenReturn(Optional.empty());
            
            // Act & Assert
            assertThatThrownBy(() -> userService.getUserById(999L))
                .isInstanceOf(UserNotFoundException.class)
                .hasMessage("User not found");
                
            verify(userRepository).findById(999L);
        }
        
        @Test
        @DisplayName("Should return all users")
        void getAllUsers_ShouldReturnAllUsers() {
            // Arrange
            List<User> users = Arrays.asList(testUser, testUser);
            when(userRepository.findAll()).thenReturn(users);
            
            // Act
            List<User> result = userService.getAllUsers();
            
            // Assert
            assertThat(result).hasSize(2);
            assertThat(result).containsExactlyInAnyOrder(testUser, testUser);
            
            // Verify
            verify(userRepository).findAll();
        }
    }
    
    @Nested
    @DisplayName("Update User Tests")
    class UpdateUserTests {
        
        @Test
        @DisplayName("Should update user successfully")
        void updateUser_ShouldUpdateUserSuccessfully() {
            // Arrange
            when(userRepository.findById(1L)).thenReturn(Optional.of(testUser));
            when(userRepository.save(any(User.class))).thenReturn(testUser);
            
            // Act
            User result = userService.updateUser(1L, updateRequest);
            
            // Assert
            assertThat(result).isNotNull();
            assertThat(result.getName()).isEqualTo(updateRequest.getName());
            assertThat(result.getEmail()).isEqualTo(updateRequest.getEmail());
            
            // Verify
            verify(userRepository).findById(1L);
            verify(userRepository).save(testUser);
        }
        
        @Test
        @DisplayName("Should update only provided fields")
        void updateUser_WithPartialData_ShouldUpdateOnlyProvidedFields() {
            // Arrange
            UpdateUserRequest partialRequest = UpdateUserRequest.builder()
                .name("New Name")
                .build();
            when(userRepository.findById(1L)).thenReturn(Optional.of(testUser));
            when(userRepository.save(any(User.class))).thenReturn(testUser);
            
            // Act
            User result = userService.updateUser(1L, partialRequest);
            
            // Assert
            assertThat(result.getName()).isEqualTo("New Name");
            assertThat(result.getEmail()).isEqualTo(testUser.getEmail()); // Unchanged
            
            // Verify
            verify(userRepository).findById(1L);
            verify(userRepository).save(testUser);
        }
    }
    
    @Nested
    @DisplayName("Delete User Tests")
    class DeleteUserTests {
        
        @Test
        @DisplayName("Should delete user successfully")
        void deleteUser_ShouldDeleteUserSuccessfully() {
            // Arrange
            when(userRepository.findById(1L)).thenReturn(Optional.of(testUser));
            doNothing().when(userRepository).delete(testUser);
            
            // Act
            userService.deleteUser(1L);
            
            // Assert & Verify
            verify(userRepository).findById(1L);
            verify(userRepository).delete(testUser);
        }
        
        @Test
        @DisplayName("Should throw exception when user not found")
        void deleteUser_WhenUserNotFound_ShouldThrowException() {
            // Arrange
            when(userRepository.findById(999L)).thenReturn(Optional.empty());
            
            // Act & Assert
            assertThatThrownBy(() -> userService.deleteUser(999L))
                .isInstanceOf(UserNotFoundException.class)
                .hasMessage("User not found");
                
            verify(userRepository).findById(999L);
            verify(userRepository, never()).delete(any(User.class));
        }
    }
}
```

## Unit Test cho Controller Layer

### Ví dụ: UserController

```java
@RestController
@RequestMapping("/api/users")
@Validated
public class UserController {
    
    @Autowired
    private UserService userService;
    
    @PostMapping
    public ResponseEntity<UserResponse> createUser(@Valid @RequestBody CreateUserRequest request) {
        User user = userService.createUser(request);
        UserResponse response = UserResponse.from(user);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }
    
    @GetMapping("/{id}")
    public ResponseEntity<UserResponse> getUserById(@PathVariable Long id) {
        User user = userService.getUserById(id);
        UserResponse response = UserResponse.from(user);
        return ResponseEntity.ok(response);
    }
    
    @GetMapping
    public ResponseEntity<List<UserResponse>> getAllUsers() {
        List<User> users = userService.getAllUsers();
        List<UserResponse> responses = users.stream()
            .map(UserResponse::from)
            .collect(Collectors.toList());
        return ResponseEntity.ok(responses);
    }
    
    @PutMapping("/{id}")
    public ResponseEntity<UserResponse> updateUser(@PathVariable Long id, 
                                                  @Valid @RequestBody UpdateUserRequest request) {
        User user = userService.updateUser(id, request);
        UserResponse response = UserResponse.from(user);
        return ResponseEntity.ok(response);
    }
    
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteUser(@PathVariable Long id) {
        userService.deleteUser(id);
        return ResponseEntity.noContent().build();
    }
}
```

### Unit Test cho UserController

```java
@ExtendWith(MockitoExtension.class)
class UserControllerTest {
    
    @Mock
    private UserService userService;
    
    @InjectMocks
    private UserController userController;
    
    private User testUser;
    private CreateUserRequest createRequest;
    private UpdateUserRequest updateRequest;
    private UserResponse userResponse;
    
    @BeforeEach
    void setUp() {
        testUser = User.builder()
            .id(1L)
            .email("test@example.com")
            .name("Test User")
            .status(UserStatus.ACTIVE)
            .build();
            
        createRequest = CreateUserRequest.builder()
            .email("test@example.com")
            .name("Test User")
            .password("password123")
            .build();
            
        updateRequest = UpdateUserRequest.builder()
            .name("Updated Name")
            .email("updated@example.com")
            .build();
            
        userResponse = UserResponse.builder()
            .id(1L)
            .email("test@example.com")
            .name("Test User")
            .status(UserStatus.ACTIVE)
            .build();
    }
    
    @Nested
    @DisplayName("Create User Endpoint Tests")
    class CreateUserTests {
        
        @Test
        @DisplayName("Should create user and return 201")
        void createUser_ShouldReturnCreatedUser() {
            // Arrange
            when(userService.createUser(createRequest)).thenReturn(testUser);
            
            // Act
            ResponseEntity<UserResponse> response = userController.createUser(createRequest);
            
            // Assert
            assertThat(response.getStatusCode()).isEqualTo(HttpStatus.CREATED);
            assertThat(response.getBody()).isNotNull();
            assertThat(response.getBody().getEmail()).isEqualTo(createRequest.getEmail());
            assertThat(response.getBody().getName()).isEqualTo(createRequest.getName());
            
            // Verify
            verify(userService).createUser(createRequest);
        }
        
        @Test
        @DisplayName("Should handle validation errors")
        void createUser_WithInvalidData_ShouldThrowValidationException() {
            // Arrange
            CreateUserRequest invalidRequest = CreateUserRequest.builder()
                .email("invalid-email")
                .name("")
                .password("123")
                .build();
            
            // Act & Assert
            assertThatThrownBy(() -> userController.createUser(invalidRequest))
                .isInstanceOf(MethodArgumentNotValidException.class);
        }
    }
    
    @Nested
    @DisplayName("Get User Endpoint Tests")
    class GetUserTests {
        
        @Test
        @DisplayName("Should return user by id")
        void getUserById_ShouldReturnUser() {
            // Arrange
            when(userService.getUserById(1L)).thenReturn(testUser);
            
            // Act
            ResponseEntity<UserResponse> response = userController.getUserById(1L);
            
            // Assert
            assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
            assertThat(response.getBody()).isNotNull();
            assertThat(response.getBody().getId()).isEqualTo(1L);
            
            // Verify
            verify(userService).getUserById(1L);
        }
        
        @Test
        @DisplayName("Should return all users")
        void getAllUsers_ShouldReturnAllUsers() {
            // Arrange
            List<User> users = Arrays.asList(testUser);
            when(userService.getAllUsers()).thenReturn(users);
            
            // Act
            ResponseEntity<List<UserResponse>> response = userController.getAllUsers();
            
            // Assert
            assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
            assertThat(response.getBody()).hasSize(1);
            assertThat(response.getBody().get(0).getId()).isEqualTo(1L);
            
            // Verify
            verify(userService).getAllUsers();
        }
    }
    
    @Nested
    @DisplayName("Update User Endpoint Tests")
    class UpdateUserTests {
        
        @Test
        @DisplayName("Should update user successfully")
        void updateUser_ShouldReturnUpdatedUser() {
            // Arrange
            when(userService.updateUser(1L, updateRequest)).thenReturn(testUser);
            
            // Act
            ResponseEntity<UserResponse> response = userController.updateUser(1L, updateRequest);
            
            // Assert
            assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
            assertThat(response.getBody()).isNotNull();
            
            // Verify
            verify(userService).updateUser(1L, updateRequest);
        }
    }
    
    @Nested
    @DisplayName("Delete User Endpoint Tests")
    class DeleteUserTests {
        
        @Test
        @DisplayName("Should delete user and return 204")
        void deleteUser_ShouldReturnNoContent() {
            // Arrange
            doNothing().when(userService).deleteUser(1L);
            
            // Act
            ResponseEntity<Void> response = userController.deleteUser(1L);
            
            // Assert
            assertThat(response.getStatusCode()).isEqualTo(HttpStatus.NO_CONTENT);
            assertThat(response.getBody()).isNull();
            
            // Verify
            verify(userService).deleteUser(1L);
        }
    }
}
```

## Unit Test cho Repository Layer

### Sử dụng @DataJpaTest

```java
@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
class UserRepositoryTest {
    
    @Autowired
    private TestEntityManager entityManager;
    
    @Autowired
    private UserRepository userRepository;
    
    private User testUser;
    
    @BeforeEach
    void setUp() {
        testUser = User.builder()
            .email("test@example.com")
            .name("Test User")
            .password("encodedPassword")
            .status(UserStatus.ACTIVE)
            .build();
    }
    
    @Test
    @DisplayName("Should find user by email")
    void findByEmail_ShouldReturnUser() {
        // Arrange
        entityManager.persistAndFlush(testUser);
        
        // Act
        Optional<User> result = userRepository.findByEmail("test@example.com");
        
        // Assert
        assertThat(result).isPresent();
        assertThat(result.get().getEmail()).isEqualTo("test@example.com");
    }
    
    @Test
    @DisplayName("Should return empty when user not found")
    void findByEmail_WhenUserNotFound_ShouldReturnEmpty() {
        // Act
        Optional<User> result = userRepository.findByEmail("nonexistent@example.com");
        
        // Assert
        assertThat(result).isEmpty();
    }
    
    @Test
    @DisplayName("Should check if email exists")
    void existsByEmail_ShouldReturnTrue() {
        // Arrange
        entityManager.persistAndFlush(testUser);
        
        // Act
        boolean exists = userRepository.existsByEmail("test@example.com");
        
        // Assert
        assertThat(exists).isTrue();
    }
    
    @Test
    @DisplayName("Should find users by status")
    void findByStatus_ShouldReturnUsers() {
        // Arrange
        User activeUser = User.builder()
            .email("active@example.com")
            .name("Active User")
            .password("password")
            .status(UserStatus.ACTIVE)
            .build();
            
        User inactiveUser = User.builder()
            .email("inactive@example.com")
            .name("Inactive User")
            .password("password")
            .status(UserStatus.INACTIVE)
            .build();
            
        entityManager.persistAndFlush(activeUser);
        entityManager.persistAndFlush(inactiveUser);
        
        // Act
        List<User> activeUsers = userRepository.findByStatus(UserStatus.ACTIVE);
        
        // Assert
        assertThat(activeUsers).hasSize(1);
        assertThat(activeUsers.get(0).getStatus()).isEqualTo(UserStatus.ACTIVE);
    }
}
```

## Integration Test

### Sử dụng @SpringBootTest

```java
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@TestPropertySource(properties = {
    "spring.datasource.url=jdbc:h2:mem:testdb",
    "spring.jpa.hibernate.ddl-auto=create-drop"
})
class UserIntegrationTest {
    
    @Autowired
    private TestRestTemplate restTemplate;
    
    @Autowired
    private UserRepository userRepository;
    
    @Autowired
    private PasswordEncoder passwordEncoder;
    
    @AfterEach
    void tearDown() {
        userRepository.deleteAll();
    }
    
    @Test
    @DisplayName("Should create user through full stack")
    void createUser_ThroughFullStack_ShouldWork() {
        // Arrange
        CreateUserRequest request = CreateUserRequest.builder()
            .email("integration@example.com")
            .name("Integration Test User")
            .password("password123")
            .build();
            
        // Act
        ResponseEntity<UserResponse> response = restTemplate.postForEntity(
            "/api/users", 
            request, 
            UserResponse.class
        );
        
        // Assert
        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(response.getBody()).isNotNull();
        assertThat(response.getBody().getEmail()).isEqualTo("integration@example.com");
        
        // Verify database
        Optional<User> savedUser = userRepository.findByEmail("integration@example.com");
        assertThat(savedUser).isPresent();
        assertThat(savedUser.get().getName()).isEqualTo("Integration Test User");
    }
    
    @Test
    @DisplayName("Should get user by id through full stack")
    void getUserById_ThroughFullStack_ShouldWork() {
        // Arrange
        User user = User.builder()
            .email("test@example.com")
            .name("Test User")
            .password(passwordEncoder.encode("password"))
            .status(UserStatus.ACTIVE)
            .build();
        User savedUser = userRepository.save(user);
        
        // Act
        ResponseEntity<UserResponse> response = restTemplate.getForEntity(
            "/api/users/" + savedUser.getId(), 
            UserResponse.class
        );
        
        // Assert
        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(response.getBody()).isNotNull();
        assertThat(response.getBody().getId()).isEqualTo(savedUser.getId());
        assertThat(response.getBody().getEmail()).isEqualTo("test@example.com");
    }
}
```

## Test Configuration và Profiles

### Test Configuration Class

```java
@TestConfiguration
public class TestConfig {
    
    @Bean
    @Primary
    public PasswordEncoder testPasswordEncoder() {
        return new BCryptPasswordEncoder();
    }
    
    @Bean
    @Primary
    public EmailService mockEmailService() {
        return Mockito.mock(EmailService.class);
    }
    
    @Bean
    public Clock testClock() {
        return Clock.fixed(Instant.parse("2023-01-01T00:00:00Z"), ZoneOffset.UTC);
    }
}
```

### Sử dụng Test Configuration

```java
@SpringBootTest
@Import(TestConfig.class)
@ActiveProfiles("test")
class UserServiceIntegrationTest {
    
    @Autowired
    private UserService userService;
    
    @Autowired
    private EmailService emailService;
    
    @Test
    void testWithMockEmailService() {
        // Test implementation
    }
}
```

## Mocking và Test Doubles

### Các loại Mock

```java
@ExtendWith(MockitoExtension.class)
class MockingExamplesTest {
    
    @Mock
    private UserRepository userRepository;
    
    @Spy
    private UserService userService;
    
    @Captor
    private ArgumentCaptor<User> userCaptor;
    
    @Test
    void mockExample() {
        // Mock behavior
        when(userRepository.findById(1L)).thenReturn(Optional.of(testUser));
        
        // Verify interactions
        verify(userRepository).findById(1L);
        verify(userRepository, times(1)).findById(1L);
        verify(userRepository, never()).delete(any());
        
        // Argument captor
        verify(userRepository).save(userCaptor.capture());
        User capturedUser = userCaptor.getValue();
        assertThat(capturedUser.getEmail()).isEqualTo("test@example.com");
    }
    
    @Test
    void spyExample() {
        // Partial mocking with spy
        doReturn(testUser).when(userService).getUserById(1L);
        
        User result = userService.getUserById(1L);
        assertThat(result).isEqualTo(testUser);
    }
}
```

### Advanced Mocking

```java
@Test
void advancedMockingExample() {
    // Stubbing with answers
    when(userRepository.save(any(User.class))).thenAnswer(invocation -> {
        User user = invocation.getArgument(0);
        user.setId(1L);
        return user;
    });
    
    // Stubbing with callbacks
    doAnswer(invocation -> {
        User user = invocation.getArgument(0);
        user.setCreatedAt(LocalDateTime.now());
        return null;
    }).when(userRepository).save(any(User.class));
    
    // Stubbing with exceptions
    when(userRepository.findById(999L))
        .thenThrow(new RuntimeException("Database error"));
    
    // Stubbing with multiple calls
    when(userRepository.findById(anyLong()))
        .thenReturn(Optional.of(testUser))
        .thenReturn(Optional.empty())
        .thenThrow(new RuntimeException("Error"));
}
```

## Assertions và Matchers

### JUnit 5 Assertions

```java
@Test
void junitAssertionsExample() {
    User user = new User();
    user.setId(1L);
    user.setEmail("test@example.com");
    user.setName("Test User");
    
    // Basic assertions
    assertNotNull(user);
    assertEquals(1L, user.getId());
    assertNotEquals(2L, user.getId());
    assertTrue(user.getEmail().contains("@"));
    assertFalse(user.getEmail().isEmpty());
    
    // Array/Collection assertions
    List<User> users = Arrays.asList(user);
    assertArrayEquals(new User[]{user}, users.toArray());
    
    // Exception assertions
    assertThrows(IllegalArgumentException.class, () -> {
        throw new IllegalArgumentException("Test exception");
    });
    
    // Timeout assertions
    assertTimeout(Duration.ofSeconds(1), () -> {
        Thread.sleep(500);
    });
}
```

### AssertJ Assertions

```java
@Test
void assertJExample() {
    User user = new User();
    user.setId(1L);
    user.setEmail("test@example.com");
    user.setName("Test User");
    user.setStatus(UserStatus.ACTIVE);
    
    // Fluent assertions
    assertThat(user)
        .isNotNull()
        .hasFieldOrPropertyWithValue("id", 1L)
        .hasFieldOrPropertyWithValue("email", "test@example.com")
        .hasFieldOrPropertyWithValue("status", UserStatus.ACTIVE);
    
    // String assertions
    assertThat(user.getEmail())
        .isNotBlank()
        .contains("@")
        .endsWith(".com")
        .matches("^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$");
    
    // Collection assertions
    List<User> users = Arrays.asList(user);
    assertThat(users)
        .hasSize(1)
        .contains(user)
        .doesNotContainNull()
        .extracting(User::getEmail)
        .containsExactly("test@example.com");
    
    // Exception assertions
    assertThatThrownBy(() -> {
        throw new IllegalArgumentException("Test exception");
    })
        .isInstanceOf(IllegalArgumentException.class)
        .hasMessage("Test exception")
        .hasNoCause();
    
    // Soft assertions
    SoftAssertions softly = new SoftAssertions();
    softly.assertThat(user.getId()).isEqualTo(1L);
    softly.assertThat(user.getEmail()).isEqualTo("test@example.com");
    softly.assertAll();
}
```

## Test Data Management

### Test Data Builders

```java
public class UserTestDataBuilder {
    
    private Long id;
    private String email = "test@example.com";
    private String name = "Test User";
    private String password = "password123";
    private UserStatus status = UserStatus.ACTIVE;
    private LocalDateTime createdAt = LocalDateTime.now();
    
    public static UserTestDataBuilder aUser() {
        return new UserTestDataBuilder();
    }
    
    public UserTestDataBuilder withId(Long id) {
        this.id = id;
        return this;
    }
    
    public UserTestDataBuilder withEmail(String email) {
        this.email = email;
        return this;
    }
    
    public UserTestDataBuilder withName(String name) {
        this.name = name;
        return this;
    }
    
    public UserTestDataBuilder withStatus(UserStatus status) {
        this.status = status;
        return this;
    }
    
    public User build() {
        User user = new User();
        user.setId(id);
        user.setEmail(email);
        user.setName(name);
        user.setPassword(password);
        user.setStatus(status);
        user.setCreatedAt(createdAt);
        return user;
    }
}

// Usage in tests
@Test
void testWithBuilder() {
    User user = UserTestDataBuilder.aUser()
        .withId(1L)
        .withEmail("custom@example.com")
        .withStatus(UserStatus.INACTIVE)
        .build();
        
    assertThat(user.getEmail()).isEqualTo("custom@example.com");
}
```

### Test Fixtures

```java
@Component
public class UserTestFixtures {
    
    public User createActiveUser() {
        return User.builder()
            .id(1L)
            .email("active@example.com")
            .name("Active User")
            .password("password")
            .status(UserStatus.ACTIVE)
            .build();
    }
    
    public User createInactiveUser() {
        return User.builder()
            .id(2L)
            .email("inactive@example.com")
            .name("Inactive User")
            .password("password")
            .status(UserStatus.INACTIVE)
            .build();
    }
    
    public CreateUserRequest createUserRequest() {
        return CreateUserRequest.builder()
            .email("new@example.com")
            .name("New User")
            .password("password123")
            .build();
    }
}
```

## Code Coverage với JaCoCo

### Cấu hình JaCoCo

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
        <execution>
            <id>check</id>
            <goals>
                <goal>check</goal>
            </goals>
            <configuration>
                <rules>
                    <rule>
                        <element>BUNDLE</element>
                        <limits>
                            <limit>
                                <counter>INSTRUCTION</counter>
                                <value>COVEREDRATIO</value>
                                <minimum>0.80</minimum>
                            </limit>
                        </limits>
                    </rule>
                </rules>
            </configuration>
        </execution>
    </executions>
</plugin>
```

### Chạy Coverage

```bash
# Chạy test với coverage
mvn clean test jacoco:report

# Chạy test với coverage check
mvn clean test jacoco:report jacoco:check

# Xem báo cáo
open target/site/jacoco/index.html
```

## Best Practices và Patterns

### 1. Test Naming Convention

```java
// Pattern: methodName_WhenCondition_ShouldExpectedResult
@Test
void createUser_WhenEmailExists_ShouldThrowException() {
    // Test implementation
}

@Test
void getUserById_WhenUserNotFound_ShouldReturnNull() {
    // Test implementation
}
```

### 2. Test Organization

```java
@ExtendWith(MockitoExtension.class)
class UserServiceTest {
    
    // Group related tests
    @Nested
    @DisplayName("Create User Tests")
    class CreateUserTests {
        // Create user related tests
    }
    
    @Nested
    @DisplayName("Update User Tests")
    class UpdateUserTests {
        // Update user related tests
    }
}
```

### 3. Test Data Management

```java
@ExtendWith(MockitoExtension.class)
class UserServiceTest {
    
    // Use @BeforeEach for common setup
    @BeforeEach
    void setUp() {
        // Common test data setup
    }
    
    // Use @AfterEach for cleanup
    @AfterEach
    void tearDown() {
        // Cleanup if needed
    }
}
```

### 4. Mock Management

```java
@ExtendWith(MockitoExtension.class)
class UserServiceTest {
    
    @Mock
    private UserRepository userRepository;
    
    @Mock
    private EmailService emailService;
    
    @InjectMocks
    private UserService userService;
    
    @Test
    void testMethod() {
        // Reset mocks if needed
        reset(userRepository, emailService);
        
        // Test implementation
    }
}
```

### 5. Exception Testing

```java
@Test
void testExceptionHandling() {
    // Test exception throwing
    assertThatThrownBy(() -> userService.getUserById(999L))
        .isInstanceOf(UserNotFoundException.class)
        .hasMessage("User not found")
        .hasNoCause();
    
    // Test exception with cause
    assertThatThrownBy(() -> userService.createUser(invalidRequest))
        .isInstanceOf(ValidationException.class)
        .hasMessage("Invalid request")
        .hasCauseInstanceOf(IllegalArgumentException.class);
}
```

## Troubleshooting

### Lỗi thường gặp

#### 1. Spring Context Loading Issues

```java
// Problem: Context fails to load
@SpringBootTest
class UserServiceTest {
    // Test implementation
}

// Solution: Use @MockBean instead of @Mock
@SpringBootTest
class UserServiceTest {
    @MockBean
    private UserRepository userRepository;
}
```

#### 2. Transaction Issues

```java
// Problem: Data not persisted in tests
@Test
@Transactional
void testWithTransaction() {
    // Test implementation
}

// Solution: Use @Rollback(false) for integration tests
@Test
@Transactional
@Rollback(false)
void testWithCommit() {
    // Test implementation
}
```

#### 3. Mock Verification Issues

```java
// Problem: Mock not called as expected
@Test
void testMockVerification() {
    // Arrange
    when(userRepository.findById(1L)).thenReturn(Optional.of(testUser));
    
    // Act
    userService.getUserById(1L);
    
    // Assert - Use InOrder for sequence verification
    InOrder inOrder = inOrder(userRepository);
    inOrder.verify(userRepository).findById(1L);
}
```

#### 4. Test Data Isolation

```java
// Problem: Tests affecting each other
@ExtendWith(MockitoExtension.class)
class UserServiceTest {
    
    @BeforeEach
    void setUp() {
        // Reset mocks
        reset(userRepository);
    }
    
    @AfterEach
    void tearDown() {
        // Clean up
        clearInvocations(userRepository);
    }
}
```

### Debug Tips

```java
@Test
void debugTest() {
    // Enable debug logging
    when(userRepository.findById(1L)).thenAnswer(invocation -> {
        System.out.println("Repository called with id: " + invocation.getArgument(0));
        return Optional.of(testUser);
    });
    
    // Use ArgumentCaptor for debugging
    ArgumentCaptor<User> userCaptor = ArgumentCaptor.forClass(User.class);
    verify(userRepository).save(userCaptor.capture());
    
    User capturedUser = userCaptor.getValue();
    System.out.println("Captured user: " + capturedUser);
}
```

## Kết luận

Unit testing trong Spring Boot là một kỹ năng quan trọng giúp:

- **Đảm bảo chất lượng code**
- **Phát hiện lỗi sớm**
- **Tăng confidence khi refactor**
- **Tạo documentation sống**

### Checklist cho Unit Test tốt:

- Test coverage > 80%
- Test cases cho happy path và edge cases
- Proper mocking và verification
- Clear test names và organization
- Independent và repeatable tests
- Fast execution (< 1s per test)
- No external dependencies

### Tài liệu tham khảo:

- [Spring Boot Testing Documentation](https://spring.io/guides/gs/testing-web/)
- [JUnit 5 User Guide](https://junit.org/junit5/docs/current/user-guide/)
- [Mockito Documentation](https://javadoc.io/doc/org.mockito/mockito-core/latest/org.mockito/Mockito.html)
- [AssertJ Documentation](https://assertj.github.io/doc/)

---

**Tác giả**: Development Team  
**Ngày cập nhật**: 16/09/2025  
**Phiên bản**: 2.0
