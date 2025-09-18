package com.example.springapp.service;

import java.util.List;
import java.util.Optional;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.example.springapp.model.Poll;
import com.example.springapp.repository.PollRepository;

@Service
public class PollService {

    @Autowired
    private PollRepository pollRepository;

    // Create
    public Poll createPoll(Poll poll) {
        return pollRepository.save(poll);
    }

    // Get all polls
    public List<Poll> getAllPolls() {
        return pollRepository.findAll();
    }

    // Get poll by ID
    public Optional<Poll> getPollById(Long id) {
        return pollRepository.findById(id);
    }

    // Update poll
    public Poll updatePoll(Long id, Poll pollDetails) {
        Poll poll = pollRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Poll not found"));

        poll.setTitle(pollDetails.getTitle());
        poll.setDescription(pollDetails.getDescription());
        poll.setActive(pollDetails.isActive());
        poll.setStartDate(pollDetails.getStartDate());
        poll.setEndDate(pollDetails.getEndDate());

        return pollRepository.save(poll);
    }

    // Delete poll
    public void deletePoll(Long id) {
        Poll poll = pollRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Poll not found"));

        pollRepository.delete(poll);
    }
}
