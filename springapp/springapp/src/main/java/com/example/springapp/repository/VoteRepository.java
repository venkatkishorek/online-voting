package com.example.springapp.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.example.springapp.model.Vote;

@Repository
public interface VoteRepository extends JpaRepository<Vote, Long> {
}
