package com.example.springapp.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import com.example.springapp.model.Vote;
import com.example.springapp.service.VoteService;

import java.util.List;

@RestController
@RequestMapping("/api/votes")
@CrossOrigin(origins = "http://localhost:4200")
public class VoteController {

    @Autowired
    private VoteService voteService;

    @PostMapping("/{userId}/{candidateId}/{pollId}")
    public Vote createVote(@PathVariable Long userId,
                           @PathVariable Long candidateId,
                           @PathVariable Long pollId) {
        return voteService.createVote(userId, candidateId, pollId);
    }

    @GetMapping
    public List<Vote> getAllVotes() {
        return voteService.getAllVotes();
    }

    @GetMapping("/{id}")
    public Vote getVoteById(@PathVariable Long id) {
        return voteService.getVoteById(id)
                .orElseThrow(() -> new RuntimeException("Vote not found"));
    }

    @DeleteMapping("/{id}")
    public String deleteVote(@PathVariable Long id) {
        voteService.deleteVote(id);
        return "Vote deleted successfully";
    }
}
