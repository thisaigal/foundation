package com.ngoplatform;

import com.ngoplatform.service.RazorpayGateway;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.util.Base64;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.header;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;

class RazorpayGatewayTest {

    @Test
    void providerCredentialErrorsReturnSafeActionableMessage() {
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        RazorpayGateway gateway = new RazorpayGateway(builder, "rzp_test_example", "private-test-secret");

        server.expect(requestTo("https://api.razorpay.com/v1/orders"))
                .andExpect(method(HttpMethod.POST))
                .andExpect(header(
                        HttpHeaders.AUTHORIZATION,
                        "Basic " + Base64.getEncoder().encodeToString(
                                "rzp_test_example:private-test-secret".getBytes(StandardCharsets.UTF_8))
                ))
                .andRespond(withStatus(HttpStatus.UNAUTHORIZED)
                        .contentType(MediaType.APPLICATION_JSON)
                        .body("{\"error\":{\"code\":\"BAD_REQUEST_ERROR\",\"description\":\"Invalid credentials\"}}"));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> gateway.createOrder(1000L, "donation-1", 1L)
        );

        assertEquals(HttpStatus.BAD_GATEWAY, exception.getStatusCode());
        assertFalse(exception.getReason().contains("private-test-secret"));
        assertFalse(exception.getReason().contains("Invalid credentials"));
        server.verify();
    }

    @Test
    void missingCredentialsReturnServiceUnavailable() {
        RazorpayGateway gateway = new RazorpayGateway(RestClient.builder(), "  ", "");
        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> gateway.createOrder(1000L, "donation-1", 1L)
        );
        assertEquals(HttpStatus.SERVICE_UNAVAILABLE, exception.getStatusCode());
    }
}
