package com.mcp.auth.repository;

import com.mcp.auth.model.UserAccount;
import com.mcp.auth.model.UserRole;
import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

@Repository
public class UserRepository {

    private static final Logger log = LoggerFactory.getLogger(UserRepository.class);
    private final Map<String, UserAccount> usersByEmail = new ConcurrentHashMap<>();
    private final Map<String, UserAccount> usersByToken = new ConcurrentHashMap<>();

    @PostConstruct
    public void initSeedData() {
        log.info("Initializing in-memory seed data for Auth & Authorization Service...");

        Instant now = Instant.now();

        // 1. Alice - Admin (Full permissions)
        UserAccount alice = new UserAccount(
                "USER-001",
                "Alice Vance",
                "alice@company.com",
                "admin123",
                UserRole.ROLE_ADMIN,
                true,
                "token-alice-admin-xyz",
                now
        );
        save(alice);

        // 2. Bob - Billing Agent (Billing read/write/pay, Customer read)
        UserAccount bob = new UserAccount(
                "USER-002",
                "Bob Martinez",
                "bob@company.com",
                "billing123",
                UserRole.ROLE_BILLING_AGENT,
                true,
                "token-bob-billing-xyz",
                now
        );
        save(bob);

        // 3. Charlie - Customer Support (Customer read/write, Billing read)
        UserAccount charlie = new UserAccount(
                "USER-003",
                "Charlie Davis",
                "charlie@company.com",
                "support123",
                UserRole.ROLE_CUSTOMER_SUPPORT,
                true,
                "token-charlie-support-xyz",
                now
        );
        save(charlie);

        // 4. Diana - Read Only (Customer read, Billing read)
        UserAccount diana = new UserAccount(
                "USER-004",
                "Diana Prince",
                "diana@company.com",
                "readonly123",
                UserRole.ROLE_READONLY,
                true,
                "token-diana-readonly-xyz",
                now
        );
        save(diana);

        // 5. Eve - Suspended / Attacker persona (No permissions)
        UserAccount eve = new UserAccount(
                "USER-005",
                "Eve Hacker",
                "eve@company.com",
                "eve123",
                UserRole.ROLE_SUSPENDED,
                false,
                "token-eve-suspended-xyz",
                now
        );
        save(eve);

        log.info("Initialized {} demo user accounts with configured RBAC permissions.", usersByEmail.size());
    }

    public void save(UserAccount user) {
        usersByEmail.put(user.getEmail().toLowerCase(), user);
        usersByToken.put(user.getToken(), user);
    }

    public Optional<UserAccount> findByEmail(String email) {
        if (email == null) return Optional.empty();
        return Optional.ofNullable(usersByEmail.get(email.toLowerCase().trim()));
    }

    public Optional<UserAccount> findByToken(String token) {
        if (token == null) return Optional.empty();
        return Optional.ofNullable(usersByToken.get(token.trim()));
    }

    public List<UserAccount> findAll() {
        return new ArrayList<>(usersByEmail.values());
    }
}
