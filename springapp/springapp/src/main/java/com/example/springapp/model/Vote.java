package com.example.springapp.model;

import java.time.LocalDateTime;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "votes")
public class Vote {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private LocalDateTime votedAt = LocalDateTime.now();

    @ManyToOne
    @JoinColumn(name = "user_id")
    private User user;

    @ManyToOne
    @JoinColumn(name = "candidate_id")
    private Candidate candidate;

    @ManyToOne
    @JoinColumn(name = "poll_id")
    private Poll poll;

    // Getters and Setters
    public Long getId() {
        return id;
    }

    public LocalDateTime getVotedAt() {
        return votedAt;
    }

    public User getUser() {
        return user;
    }

    public Candidate getCandidate() {
        return candidate;
    }

    public Poll getPoll() {
        return poll;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public void setVotedAt(LocalDateTime votedAt) {
        this.votedAt = votedAt;
    }

    public void setUser(User user2) {
        this.user = user2;
    }

    public void setCandidate(Candidate candidate) {
        this.candidate = candidate;
    }

    public void setPoll(Poll poll) {
        this.poll = poll;
    }

    public void setUser(org.apache.catalina.User user) {
        throw new UnsupportedOperationException("Not supported yet.");
    }
}
