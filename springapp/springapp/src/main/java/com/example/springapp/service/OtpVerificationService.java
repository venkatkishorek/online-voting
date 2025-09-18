package com.example.springapp.service;

import org.apache.catalina.User;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.example.springapp.model.OtpVerification;
import com.example.springapp.repository.OtpVerificationRepository;
import com.example.springapp.repository.UserRepository;

import java.util.List;
import java.util.Optional;

@Service
public class OtpVerificationService {

    @Autowired
    private OtpVerificationRepository otpRepository;

    @Autowired
    private UserRepository userRepository;

    public OtpVerification createOtp(Long userId, OtpVerification otp) {
        User user = (User) userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        otp.setUser(user);
        return otpRepository.save(otp);
    }

    public List<OtpVerification> getAllOtps() {
        return otpRepository.findAll();
    }

    public Optional<OtpVerification> getOtpById(Long id) {
        return otpRepository.findById(id);
    }

    public OtpVerification updateOtp(Long id, OtpVerification otpDetails) {
        OtpVerification otp = otpRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("OTP not found"));

        otp.setOtpCode(otpDetails.getOtpCode());
        otp.setExpiresAt(otpDetails.getExpiresAt());
        

        return otpRepository.save(otp);
    }

    public void deleteOtp(Long id) {
        OtpVerification otp = otpRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("OTP not found"));

        otpRepository.delete(otp);
    }
}
