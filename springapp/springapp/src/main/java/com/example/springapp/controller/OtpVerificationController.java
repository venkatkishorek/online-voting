package com.example.springapp.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;

import com.example.springapp.model.OtpVerification;
import com.example.springapp.service.OtpVerificationService;

@RestController
@RequestMapping("/api/otps")
@CrossOrigin(origins = "http://localhost:4200")
public class OtpVerificationController {

    @Autowired
    private OtpVerificationService otpService;

    @PostMapping("/{userId}")
    public OtpVerification createOtp(@RequestBody OtpVerification otp, @PathVariable Long userId) {
        return otpService.createOtp(userId, otp);
    }

    @GetMapping
    public List<OtpVerification> getAllOtps() {
        return otpService.getAllOtps();
    }

    @GetMapping("/{id}")
    public OtpVerification getOtpById(@PathVariable Long id) {
        return otpService.getOtpById(id)
                .orElseThrow(() -> new RuntimeException("OTP not found"));
    }

    @PutMapping("/{id}")
    public OtpVerification updateOtp(@PathVariable Long id, @RequestBody OtpVerification otp) {
        return otpService.updateOtp(id, otp);
    }

    @DeleteMapping("/{id}")
    public String deleteOtp(@PathVariable Long id) {
        otpService.deleteOtp(id);
        return "OTP deleted successfully";
    }
}
