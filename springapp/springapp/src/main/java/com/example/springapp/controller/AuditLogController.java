package com.example.springapp.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import com.example.springapp.model.AuditLog;
import com.example.springapp.service.AuditLogService;

import java.util.List;

@RestController
@RequestMapping("/api/audit-logs")
@CrossOrigin(origins = "http://localhost:4200")
public class AuditLogController {

    @Autowired
    private AuditLogService auditLogService;

    @PostMapping("/{userId}")
    public AuditLog createAuditLog(@RequestBody AuditLog auditLog, @PathVariable Long userId) {
        return auditLogService.createAuditLog(userId, auditLog);
    }

    @GetMapping
    public List<AuditLog> getAllLogs() {
        return auditLogService.getAllLogs();
    }

    @GetMapping("/{id}")
    public AuditLog getLogById(@PathVariable Long id) {
        return auditLogService.getLogById(id)
                .orElseThrow(() -> new RuntimeException("Audit log not found"));
    }

    @DeleteMapping("/{id}")
    public String deleteLog(@PathVariable Long id) {
        auditLogService.deleteLog(id);
        return "Audit log deleted successfully";
    }
}
