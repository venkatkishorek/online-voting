package com.example.springapp.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.example.springapp.model.AuditLog;
import com.example.springapp.repository.AuditLogRepository;
import com.example.springapp.repository.UserRepository;

import java.util.List;
import java.util.Optional;

@Service
public class AuditLogService {

    @Autowired
    private AuditLogRepository auditLogRepository;

    @Autowired
    private UserRepository userRepository;

    public AuditLog createAuditLog(Long userId, AuditLog auditLog) {
        com.example.springapp.model.User user = (com.example.springapp.model.User) userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        auditLog.setUser(user);
        return auditLogRepository.save(auditLog);
    }

    public List<AuditLog> getAllLogs() {
        return auditLogRepository.findAll();
    }

    public Optional<AuditLog> getLogById(Long id) {
        return auditLogRepository.findById(id);
    }

    public void deleteLog(Long id) {
        AuditLog log = auditLogRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Audit Log not found"));
        auditLogRepository.delete(log);
    }
}
