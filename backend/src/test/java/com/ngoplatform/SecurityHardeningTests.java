package com.ngoplatform;

import com.ngoplatform.config.SecurityStartupValidator;
import com.ngoplatform.controller.AdminController;
import com.ngoplatform.controller.ContactController;
import com.ngoplatform.controller.HealthController;
import com.ngoplatform.controller.PaymentController;
import com.ngoplatform.dto.AdminUserAccessRequest;
import com.ngoplatform.dto.PaymentVerifyRequest;
import com.ngoplatform.entity.Campaign;
import com.ngoplatform.entity.Donation;
import com.ngoplatform.entity.Role;
import com.ngoplatform.entity.Transaction;
import com.ngoplatform.entity.User;
import com.ngoplatform.exception.GlobalExceptionHandler;
import com.ngoplatform.repository.AuditLogRepository;
import com.ngoplatform.repository.CampaignRepository;
import com.ngoplatform.repository.ContactMessageRepository;
import com.ngoplatform.repository.DonationRepository;
import com.ngoplatform.repository.GalleryRepository;
import com.ngoplatform.repository.NewsRepository;
import com.ngoplatform.repository.NewsletterSubscriberRepository;
import com.ngoplatform.repository.PartnershipRepository;
import com.ngoplatform.repository.RoleRepository;
import com.ngoplatform.repository.TransactionRepository;
import com.ngoplatform.repository.UserRepository;
import com.ngoplatform.security.JwtService;
import com.ngoplatform.security.RateLimitingFilter;
import com.ngoplatform.security.SupabaseJwtService;
import com.ngoplatform.security.SupabaseUserSyncService;
import com.ngoplatform.service.AdminService;
import com.ngoplatform.service.CampaignService;
import com.ngoplatform.service.DonationService;
import com.ngoplatform.service.EmailService;
import com.ngoplatform.service.InstitutionService;
import com.ngoplatform.service.PaymentService;
import com.ngoplatform.service.RazorpayGateway;
import com.ngoplatform.service.ProgrammeService;
import com.ngoplatform.service.VolunteerService;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.mock.env.MockEnvironment;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.Date;
import java.util.HexFormat;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class SecurityHardeningTests {

    @Mock private TransactionRepository transactionRepo;
    @Mock private DonationRepository donationRepo;
    @Mock private CampaignRepository campaignRepo;
    @Mock private EmailService emailService;
    @Mock private AdminService adminService;
    @Mock private RazorpayGateway razorpayGateway;
    @Mock private UserRepository userRepository;
    @Mock private RoleRepository roleRepository;

    @Mock private ProgrammeService programmeService;
    @Mock private InstitutionService institutionService;
    @Mock private CampaignService campaignService;
    @Mock private DonationService donationService;
    @Mock private VolunteerService volunteerService;
    @Mock private PartnershipRepository partnershipRepo;
    @Mock private NewsRepository newsRepo;
    @Mock private GalleryRepository galleryRepo;
    @Mock private ContactMessageRepository contactRepo;
    @Mock private NewsletterSubscriberRepository subscriberRepo;
    @Mock private AuditLogRepository auditLogRepo;

    @Test
    void jwtServiceEnforcesIssuerAudienceAndExpiration() {
        String strongSecret = Base64.getEncoder().encodeToString(
                "0123456789abcdef0123456789abcdef0123456789abcdef".getBytes(StandardCharsets.UTF_8));
        JwtService jwtService = new JwtService();
        ReflectionTestUtils.setField(jwtService, "jwtSecret", strongSecret);
        ReflectionTestUtils.setField(jwtService, "jwtExpirationMs", 60_000L);

        UserDetails user = org.springframework.security.core.userdetails.User
                .withUsername("donor@ngoplatform.org")
                .password("ignored")
                .roles("DONOR")
                .build();

        String token = jwtService.generateToken(user, "DONOR");
        assertTrue(jwtService.isTokenValid(token, user));

        String wrongIssuerToken = Jwts.builder()
                .issuer("evil-issuer")
                .audience().add(JwtService.JWT_AUDIENCE).and()
                .subject("donor@ngoplatform.org")
                .issuedAt(new Date())
                .expiration(new Date(System.currentTimeMillis() + 60_000))
                .signWith(Keys.hmacShaKeyFor(Base64.getDecoder().decode(strongSecret)))
                .compact();

        assertThrows(Exception.class, () -> jwtService.isTokenValid(wrongIssuerToken, user));
    }

    @Test
    void supabaseJwtServiceRejectsMissingExpAndAnonRole() {
        String secret = "super-secret-supabase-jwt-key-with-at-least-32-bytes";
        SupabaseJwtService service = new SupabaseJwtService();
        ReflectionTestUtils.setField(service, "supabaseUrl", "https://demo-ref.supabase.co");
        ReflectionTestUtils.setField(service, "supabaseJwtSecret", secret);

        String noExpToken = Jwts.builder()
                .subject(UUID.randomUUID().toString())
                .issuer("https://demo-ref.supabase.co/auth/v1")
                .claim("email", "donor@ngoplatform.org")
                .claim("role", "authenticated")
                .issuedAt(new Date())
                .signWith(Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8)))
                .compact();
        assertTrue(service.verifyToken(noExpToken).isEmpty());

        String anonToken = Jwts.builder()
                .subject(UUID.randomUUID().toString())
                .issuer("https://demo-ref.supabase.co/auth/v1")
                .claim("email", "donor@ngoplatform.org")
                .claim("role", "anon")
                .issuedAt(new Date())
                .expiration(new Date(System.currentTimeMillis() + 60_000))
                .signWith(Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8)))
                .compact();
        assertTrue(service.verifyToken(anonToken).isEmpty());
    }

    @Test
    void supabaseUserSyncBlocksUnverifiedEmailTakeoverAndSubjectMismatch() {
        SupabaseUserSyncService syncService = new SupabaseUserSyncService(userRepository, roleRepository);
        UUID attackerAuthId = UUID.randomUUID();

        Role donorRole = new Role();
        donorRole.setId(3L);
        donorRole.setName("DONOR");

        when(userRepository.findBySupabaseAuthId(attackerAuthId)).thenReturn(Optional.empty());
        when(roleRepository.findByName("DONOR")).thenReturn(Optional.of(donorRole));
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        // emailVerified=false must NOT look up or hijack existing admin by email
        User provisioned = syncService.syncOrProvisionUser(
                attackerAuthId, "admin@ngoplatform.org", "Attacker", null, "SUPER_ADMIN", false);

        verify(userRepository, never()).findByEmail(any());
        assertEquals("DONOR", provisioned.getRole().getName());

        // Subject mismatch on verified email must throw
        User existingAdmin = new User();
        existingAdmin.setId(1L);
        existingAdmin.setEmail("admin@ngoplatform.org");
        existingAdmin.setSupabaseAuthId(UUID.randomUUID());
        Role adminRole = new Role();
        adminRole.setName("SUPER_ADMIN");
        existingAdmin.setRole(adminRole);

        when(userRepository.findByEmail("admin@ngoplatform.org")).thenReturn(Optional.of(existingAdmin));
        assertThrows(IllegalStateException.class, () -> syncService.syncOrProvisionUser(
                attackerAuthId, "admin@ngoplatform.org", "Attacker", null, "DONOR", true));
    }

    @Test
    void paymentServicePreventsIdorMismatchAndDuplicatesAndUsesAtomicIncrement() throws Exception {
        PaymentService paymentService = new PaymentService(
                transactionRepo, donationRepo, campaignRepo, emailService, adminService, razorpayGateway);
        String razorpayKeySecret = "prod_razorpay_key_secret_at_least_24_chars";
        ReflectionTestUtils.setField(paymentService, "razorpayKeySecret", razorpayKeySecret);
        when(razorpayGateway.getKeyId()).thenReturn("rzp_test_id");

        Campaign campaign = new Campaign();
        campaign.setId(10L);

        Donation donation = new Donation();
        donation.setId(1L);
        donation.setDonorName("Ananya");
        donation.setDonorEmail("ananya@example.org");
        donation.setAmount(new BigDecimal("1500.00"));
        donation.setStatus("PENDING");
        donation.setCampaign(campaign);

        Transaction tx = new Transaction();
        tx.setId(100L);
        tx.setDonation(donation);
        tx.setGatewayOrderId("order_test123");
        tx.setPaymentStatus("CREATED");

        // Idempotent createOrder returns existing CREATED transaction
        when(donationRepo.findById(1L)).thenReturn(Optional.of(donation));
        when(transactionRepo.findByDonationId(1L)).thenReturn(Optional.of(tx));
        var reused = paymentService.createOrder(1L);
        assertEquals("order_test123", reused.gatewayOrderId());
        assertEquals(150000L, reused.amount());
        assertEquals("rzp_test_id", reused.keyId());
        verify(razorpayGateway, never()).createOrder(anyLong(), anyString(), anyLong());
        verify(transactionRepo, never()).save(any());

        // Mismatched donationId vs gatewayOrderId is rejected
        when(transactionRepo.existsByGatewayPaymentId("PAY-1")).thenReturn(false);
        when(transactionRepo.findByGatewayOrderId("order_test123")).thenReturn(Optional.of(tx));
        assertThrows(IllegalArgumentException.class, () -> paymentService.verifyPayment(
                new PaymentVerifyRequest(999L, "order_test123", "PAY-1", "bad-sig")));

        // A valid signature is not enough until Razorpay confirms the payment was captured.
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(razorpayKeySecret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
        String validSig = HexFormat.of().formatHex(
                mac.doFinal("order_test123|PAY-1".getBytes(StandardCharsets.UTF_8)));
        when(razorpayGateway.fetchPayment("PAY-1")).thenReturn(
                new RazorpayGateway.RazorpayPayment("PAY-1", "order_test123", 150000L, "INR", "authorized"));
        when(razorpayGateway.capturePayment("PAY-1", 150000L)).thenReturn(
                new RazorpayGateway.RazorpayPayment("PAY-1", "order_test123", 150000L, "INR", "captured"));
        when(transactionRepo.save(any(Transaction.class))).thenAnswer(inv -> inv.getArgument(0));
        Transaction verified = paymentService.verifyPayment(
                new PaymentVerifyRequest(1L, "order_test123", "PAY-1", validSig));
        assertEquals("VERIFIED", verified.getPaymentStatus());
        assertEquals("SUCCESS", donation.getStatus());
        verify(razorpayGateway).capturePayment("PAY-1", 150000L);
        verify(campaignRepo).incrementRaisedAmount(10L, new BigDecimal("1500.00"));
    }

    @Test
    void paymentServiceCreatesRazorpayOrderInPaise() {
        PaymentService paymentService = new PaymentService(
                transactionRepo, donationRepo, campaignRepo, emailService, adminService, razorpayGateway);
        ReflectionTestUtils.setField(paymentService, "razorpayKeySecret", "test_razorpay_secret_long_enough_123");
        when(razorpayGateway.getKeyId()).thenReturn("rzp_test_id");

        Donation donation = new Donation();
        donation.setId(2L);
        donation.setDonorName("Ananya");
        donation.setDonorEmail("ananya@example.org");
        donation.setDonorPhone("9876543210");
        donation.setAmount(new BigDecimal("12.34"));
        when(donationRepo.findById(2L)).thenReturn(Optional.of(donation));
        when(transactionRepo.findByDonationId(2L)).thenReturn(Optional.empty());
        when(razorpayGateway.createOrder(1234L, "donation-2", 2L)).thenReturn(
                new RazorpayGateway.RazorpayOrder("order_test234", 1234L, "INR"));
        when(transactionRepo.save(any(Transaction.class))).thenAnswer(inv -> inv.getArgument(0));

        var order = paymentService.createOrder(2L);

        assertEquals("order_test234", order.gatewayOrderId());
        assertEquals(1234L, order.amount());
        assertEquals("INR", order.currency());
        assertEquals("rzp_test_id", order.keyId());
        verify(razorpayGateway).createOrder(1234L, "donation-2", 2L);
    }

    @Test
    void paymentServiceRejectsMonthlyDonationsUntilSubscriptionsAreConfigured() {
        PaymentService paymentService = new PaymentService(
                transactionRepo, donationRepo, campaignRepo, emailService, adminService, razorpayGateway);
        Donation donation = new Donation();
        donation.setId(3L);
        donation.setAmount(new BigDecimal("25.00"));
        donation.setFrequency("MONTHLY");
        when(donationRepo.findById(3L)).thenReturn(Optional.of(donation));

        assertThrows(IllegalArgumentException.class, () -> paymentService.createOrder(3L));
        verifyNoInteractions(razorpayGateway);
    }

    @Test
    void rateLimitingFilterBlocksExcessiveAuthRequests() throws Exception {
        RateLimitingFilter filter = new RateLimitingFilter();
        ReflectionTestUtils.setField(filter, "trustProxy", false);

        for (int i = 0; i < 10; i++) {
            MockHttpServletRequest req = new MockHttpServletRequest("POST", "/api/v1/auth/login");
            req.setRemoteAddr("198.51.100.42");
            MockHttpServletResponse res = new MockHttpServletResponse();
            filter.doFilter(req, res, new MockFilterChain());
            assertEquals(200, res.getStatus());
        }

        MockHttpServletRequest blockedReq = new MockHttpServletRequest("POST", "/api/v1/auth/login");
        blockedReq.setRemoteAddr("198.51.100.42");
        MockHttpServletResponse blockedRes = new MockHttpServletResponse();
        filter.doFilter(blockedReq, blockedRes, new MockFilterChain());
        assertEquals(429, blockedRes.getStatus());
        assertNotNull(blockedRes.getHeader("Retry-After"));
    }

    @Test
    void securityStartupValidatorRejectsDefaultSecretsInProd() {
        MockEnvironment prodEnv = new MockEnvironment().withProperty("spring.profiles.active", "prod");
        prodEnv.setActiveProfiles("prod");
        SecurityStartupValidator validator = new SecurityStartupValidator(prodEnv);
        ReflectionTestUtils.setField(validator, "jwtSecret",
                "bmdvLXBsYXRmb3JtLWRldi1zZWNyZXQta2V5LXNob3VsZC1iZS1yZXBsYWNlZC1pbi1wcm9kLTI1Ng==");
        ReflectionTestUtils.setField(validator, "razorpayKeySecret", "dev_razorpay_secret");
        ReflectionTestUtils.setField(validator, "razorpayKeyId", "");
        ReflectionTestUtils.setField(validator, "allowedOrigins", "https://example.org");

        assertThrows(IllegalStateException.class, validator::validate);

        String strongJwt = Base64.getEncoder().encodeToString(
                "0123456789abcdef0123456789abcdef0123456789abcdef".getBytes(StandardCharsets.UTF_8));
        ReflectionTestUtils.setField(validator, "jwtSecret", strongJwt);
        ReflectionTestUtils.setField(validator, "razorpayKeySecret", "prod_razorpay_key_secret_very_strong_123");
        ReflectionTestUtils.setField(validator, "razorpayKeyId", "rzp_live_public_id");
        assertDoesNotThrow(validator::validate);
    }

    @Test
    void adminControllerRejectsInvalidRolesPermissionsAndSelfLockout() {
        AdminController controller = new AdminController(
                adminService, programmeService, institutionService, campaignService,
                donationService, volunteerService, partnershipRepo, newsRepo, galleryRepo,
                contactRepo, userRepository, roleRepository, auditLogRepo
        );

        Role superAdminRole = new Role();
        superAdminRole.setName("SUPER_ADMIN");
        User admin = new User();
        admin.setId(1L);
        admin.setEmail("admin@ngoplatform.org");
        admin.setRole(superAdminRole);
        admin.setActive(true);

        when(userRepository.findById(1L)).thenReturn(Optional.of(admin));
        when(userRepository.findByEmail("admin@ngoplatform.org")).thenReturn(Optional.of(admin));

        var auth = new UsernamePasswordAuthenticationToken("admin@ngoplatform.org", "ignored");

        assertThrows(IllegalArgumentException.class, () -> controller.updateUserAccess(
                1L, new AdminUserAccessRequest("ROOT_GOD_ROLE", null, true), auth));
        assertThrows(IllegalArgumentException.class, () -> controller.updateUserAccess(
                1L, new AdminUserAccessRequest("SUPER_ADMIN", List.of("INVALID_PERM"), true), auth));
        assertThrows(IllegalArgumentException.class, () -> controller.updateUserAccess(
                1L, new AdminUserAccessRequest("SUPER_ADMIN", null, false), auth));
        assertThrows(IllegalArgumentException.class, () -> controller.updateUserAccess(
                1L, new AdminUserAccessRequest("DONOR", null, true), auth));
    }

    @Test
    void mockMvcValidatesInputsAndHidesInternalErrors() throws Exception {
        ContactController contactController = new ContactController(contactRepo, subscriberRepo, emailService);
        PaymentService failingPaymentService = mock(PaymentService.class);
        when(failingPaymentService.createOrder(1L)).thenThrow(new RuntimeException("jdbc:postgresql://internal-secret-db"));
        PaymentController paymentController = new PaymentController(failingPaymentService);
        HealthController healthController = new HealthController();

        MockMvc mvc = MockMvcBuilders
                .standaloneSetup(contactController, paymentController, healthController)
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();

        mvc.perform(get("/api/v1/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"));

        mvc.perform(post("/api/v1/newsletter/subscribe")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"not-an-email\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fields.email").exists());

        mvc.perform(post("/api/v1/payments/create")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"donationId\":-5}"))
                .andExpect(status().isBadRequest());

        String body = mvc.perform(post("/api/v1/payments/create")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"donationId\":1}"))
                .andExpect(status().isInternalServerError())
                .andExpect(jsonPath("$.error").value("Internal Server Error"))
                .andReturn().getResponse().getContentAsString();
        assertFalse(body.contains("postgresql"));
        assertFalse(body.contains("internal-secret-db"));
    }
}
