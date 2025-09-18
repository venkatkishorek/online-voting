package com.example.springapp.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.example.springapp.model.Poll;

@Repository
public interface PollRepository extends JpaRepository<Poll, Long> {
    // Additional query methods if needed
}
